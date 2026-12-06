package com.nutrisphere.integrations.ai;

import io.netty.channel.ChannelOption;
import io.netty.handler.timeout.ReadTimeoutHandler;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.http.client.reactive.ReactorClientHttpConnector;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import reactor.netty.http.client.HttpClient;

import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;

@Component
@RequiredArgsConstructor
@Slf4j
public class AIProviderClient {

    private final AIProviderConfig config;
    private final WebClient.Builder webClientBuilder;

    private static final int MAX_RETRIES = 2;
    private static final long INITIAL_BACKOFF_MS = 1000;

    /**
     * Executes a chat completion request to the configured AI provider.
     */
    public String generateCompletion(String systemPrompt, String userPrompt) {
        return executeChatCompletion(systemPrompt, userPrompt, false, null);
    }

    /**
     * Executes a chat completion request enforcing JSON Object / JSON Schema structured output.
     */
    public String generateStructuredJson(String systemPrompt, String userPrompt, Map<String, Object> jsonSchema) {
        return executeChatCompletion(systemPrompt, userPrompt, true, jsonSchema);
    }

    private String executeChatCompletion(String systemPrompt, String userPrompt, boolean requireJson, Map<String, Object> jsonSchema) {
        if (config.getApiKey() == null || config.getApiKey().trim().isEmpty()) {
            throw new AIProviderException("AI Meal Generation service is currently unavailable: The OpenAI API key is not configured. " +
                "Please configure OPENAI_API_KEY in the application environment.");
        }

        if ("mock".equalsIgnoreCase(config.getProvider())) {
            throw new AIProviderException("Mock AI provider is strictly disabled. Real AI service integration is mandatory.");
        }

        Map<String, Object> body = new HashMap<>();
        body.put("model", config.getModel() != null && !config.getModel().isBlank() ? config.getModel() : "gpt-4o-mini");
        body.put("messages", List.of(
            Map.of("role", "system", "content", systemPrompt != null ? systemPrompt : ""),
            Map.of("role", "user", "content", userPrompt != null ? userPrompt : "")
        ));
        body.put("temperature", config.getTemperature());
        body.put("max_tokens", config.getMaxTokens() > 0 ? config.getMaxTokens() : 4000);

        if (requireJson) {
            if (jsonSchema != null && !jsonSchema.isEmpty()) {
                body.put("response_format", Map.of(
                    "type", "json_schema",
                    "json_schema", jsonSchema
                ));
            } else {
                body.put("response_format", Map.of("type", "json_object"));
            }
        }

        HttpClient nettyHttp = HttpClient.create()
            .option(ChannelOption.CONNECT_TIMEOUT_MILLIS, 10_000)
            .responseTimeout(Duration.ofSeconds(45))
            .doOnConnected(conn -> conn.addHandlerLast(new ReadTimeoutHandler(45, TimeUnit.SECONDS)));

        WebClient webClient = webClientBuilder
            .clone()
            .clientConnector(new ReactorClientHttpConnector(nettyHttp))
            .baseUrl(config.getBaseUrl() != null && !config.getBaseUrl().isBlank() ? config.getBaseUrl() : "https://api.openai.com/v1")
            .build();

        long startTime = System.currentTimeMillis();
        int attempts = 0;
        Exception lastException = null;

        while (attempts <= MAX_RETRIES) {
            attempts++;
            try {
                log.info("Dispatching AI chat completion request (attempt {}/{}) using model: {}, provider: {}", 
                    attempts, MAX_RETRIES + 1, config.getModel(), config.getProvider());

                Map<?, ?> response = webClient.post()
                    .uri("/chat/completions")
                    .header("Authorization", "Bearer " + config.getApiKey().trim())
                    .contentType(MediaType.APPLICATION_JSON)
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(Map.class)
                    .timeout(Duration.ofSeconds(45))
                    .block();

                long elapsed = System.currentTimeMillis() - startTime;

                if (response != null && response.containsKey("choices")) {
                    List<?> choices = (List<?>) response.get("choices");
                    if (!choices.isEmpty() && choices.get(0) instanceof Map<?, ?> firstChoice) {
                        Object messageObject = firstChoice.get("message");
                        if (messageObject instanceof Map<?, ?> message) {
                            Object content = message.get("content");
                            if (content instanceof String text && !text.isBlank()) {
                                log.info("AI chat completion received successfully in {}ms (response length: {} chars)", 
                                    elapsed, text.length());
                                return text;
                            }
                        }
                    }
                }

                throw new AIProviderException("AI provider returned an empty or unparseable completion payload");

            } catch (WebClientResponseException e) {
                lastException = e;
                int statusCode = e.getStatusCode().value();
                log.warn("AI provider HTTP {} response (attempt {}): {}", statusCode, attempts, e.getResponseBodyAsString());

                // Don't retry on 401 Unauthorized or 400 Bad Request
                if (statusCode == 401) {
                    throw new AIProviderException("AI Provider authentication failed: Invalid or expired API key. " +
                        "Please verify your OPENAI_API_KEY environment variable.", e);
                }
                if (statusCode == 400) {
                    throw new AIProviderException("AI Provider rejected request schema or parameters: " + e.getResponseBodyAsString(), e);
                }

                if (attempts <= MAX_RETRIES) {
                    long delayMs = INITIAL_BACKOFF_MS * attempts;
                    String retryAfter = e.getHeaders() != null ? e.getHeaders().getFirst("Retry-After") : null;
                    if (statusCode == 429 && retryAfter != null) {
                        try {
                            delayMs = Math.min(10_000L, Math.max(1000L, Long.parseLong(retryAfter.trim()) * 1000L));
                        } catch (NumberFormatException ignored) {}
                    }
                    try {
                        Thread.sleep(delayMs);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        break;
                    }
                }
            } catch (Exception e) {
                lastException = e;
                log.warn("AI provider call failed on attempt {}: {}", attempts, e.getMessage());
                if (attempts <= MAX_RETRIES) {
                    long delayMs = INITIAL_BACKOFF_MS * attempts;
                    try {
                        Thread.sleep(delayMs);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        break;
                    }
                }
            }
        }

        log.error("AI Provider request failed after {} attempts: {}", attempts, lastException != null ? lastException.getMessage() : "Unknown error");
        throw new AIProviderException("AI Meal Generation service request failed after " + attempts + 
            " attempts: " + (lastException != null ? lastException.getMessage() : "Provider unreachable"), lastException);
    }
}
