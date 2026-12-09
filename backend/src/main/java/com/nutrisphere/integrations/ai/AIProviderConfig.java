package com.nutrisphere.integrations.ai;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConfigurationProperties(prefix = "nutrisphere.ai")
@Data
public class AIProviderConfig {
    private boolean enabled = true;
    private String provider = "gemini";
    private String apiKey = "";
    private String model = "gemini-2.5-flash";
    private String baseUrl = "https://generativelanguage.googleapis.com/v1beta/openai";
    private double temperature = 0.3;
    private int maxTokens = 6000;

    public boolean isConfiguredAndEnabled() {
        if (!enabled) {
            return false;
        }
        if (apiKey == null || apiKey.trim().isEmpty()) {
            return false;
        }
        String p = provider != null ? provider.trim().toLowerCase() : "";
        return !p.equals("mock") && !p.equals("disabled") && !p.equals("none");
    }

    public String getUnavailableReason() {
        if (!enabled) {
            return "AI plan generation is disabled by configuration (nutrisphere.ai.enabled=false)";
        }
        String p = provider != null ? provider.trim().toLowerCase() : "";
        if (p.equals("mock") || p.equals("disabled") || p.equals("none")) {
            return "AI provider is set to '" + provider + "'";
        }
        if (apiKey == null || apiKey.trim().isEmpty()) {
            return "AI API key (OPENAI_API_KEY) is not configured";
        }
        return null;
    }
}
