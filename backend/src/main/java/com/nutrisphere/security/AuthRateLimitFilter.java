package com.nutrisphere.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.MDC;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Adds a per-request correlation ID to MDC/headers and enforces an in-memory sliding-window
 * rate limit on sensitive authentication endpoints (/api/auth/login, /register, /forgot-password, /2fa/*).
 */
@Component
public class AuthRateLimitFilter extends OncePerRequestFilter {

    @Value("${app.security.rate-limit.enabled:true}")
    private boolean enabled;

    @Value("${app.security.rate-limit.auth-per-minute:60}")
    private int authLimitPerMinute;

    private final Map<String, Deque<Long>> buckets = new ConcurrentHashMap<>();

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        String reqId = UUID.randomUUID().toString().substring(0, 8);
        MDC.put("requestId", reqId);
        response.setHeader("X-Request-Id", reqId);

        try {
            if (enabled && isSensitiveAuthPath(request.getRequestURI())) {
                String clientIp = extractClientKey(request);
                if (!allowRequest(clientIp)) {
                    response.setStatus(429);
                    response.setHeader("Retry-After", "60");
                    response.setContentType("application/json");
                    response.getWriter().write("{\"success\":false,\"message\":\"Too many authentication requests. Please retry after 60 seconds.\"}");
                    return;
                }
            }
            filterChain.doFilter(request, response);
        } finally {
            MDC.remove("requestId");
        }
    }

    private boolean isSensitiveAuthPath(String uri) {
        if (uri == null) return false;
        return uri.equals("/api/auth/login")
            || uri.equals("/api/auth/register")
            || uri.equals("/api/auth/forgot-password")
            || uri.equals("/api/auth/reset-password")
            || uri.equals("/api/auth/verify-email")
            || uri.equals("/api/auth/resend-verification")
            || uri.equals("/api/auth/refresh")
            || uri.equals("/api/files/upload-license")
            || uri.equals("/api/users/change-password")
            || uri.startsWith("/api/auth/2fa/");
    }

    private String extractClientKey(HttpServletRequest req) {
        String forwarded = req.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        String realIp = req.getHeader("X-Real-IP");
        if (realIp != null && !realIp.isBlank()) {
            return realIp.trim();
        }
        return req.getRemoteAddr() != null ? req.getRemoteAddr() : "unknown";
    }

    private boolean allowRequest(String key) {
        long now = System.currentTimeMillis();
        long cutoff = now - 60_000L;
        if (buckets.size() > 10_000) {
            buckets.entrySet().removeIf(e -> e.getValue().isEmpty() || e.getValue().peekLast() < cutoff);
        }
        Deque<Long> deque = buckets.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (deque) {
            while (!deque.isEmpty() && deque.peekFirst() < cutoff) {
                deque.pollFirst();
            }
            if (deque.size() >= authLimitPerMinute) {
                return false;
            }
            deque.addLast(now);
            return true;
        }
    }
}
