package com.nutrisphere.audit;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.concurrent.Executor;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuditService {
    private final AuditLogRepository repo;

    @Autowired(required = false)
    @Qualifier("taskExecutor")
    private Executor taskExecutor;

    public void log(Long userId, String action, String entityType, Long entityId, String description) {
        log(userId, action, entityType, entityId, description, resolveRequestClientIp());
    }

    public void log(Long userId, String action, String entityType, Long entityId, String description, String ipAddress) {
        String safeIp = (ipAddress != null && !ipAddress.isBlank()) ? ipAddress : "127.0.0.1";
        AuditLog entry = AuditLog.builder()
            .userId(userId)
            .action(action)
            .entityType(entityType)
            .entityId(entityId)
            .description(description)
            .ipAddress(safeIp)
            .build();

        if (taskExecutor != null) {
            Runnable saveTask = () -> persistSafely(entry);
            if (TransactionSynchronizationManager.isSynchronizationActive() && TransactionSynchronizationManager.isActualTransactionActive()) {
                TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        taskExecutor.execute(saveTask);
                    }
                });
            } else {
                taskExecutor.execute(saveTask);
            }
        } else {
            persistSafely(entry);
        }
    }

    private void persistSafely(AuditLog entry) {
        try {
            repo.save(entry);
        } catch (Exception e) {
            log.warn("Failed to save audit log: {}", e.getMessage());
        }
    }

    private String resolveRequestClientIp() {
        try {
            if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attrs) {
                HttpServletRequest req = attrs.getRequest();
                String xff = req.getHeader("X-Forwarded-For");
                if (xff != null && !xff.isBlank()) {
                    return xff.split(",")[0].trim();
                }
                String realIp = req.getHeader("X-Real-IP");
                if (realIp != null && !realIp.isBlank()) {
                    return realIp.trim();
                }
                if (req.getRemoteAddr() != null && !req.getRemoteAddr().isBlank()) {
                    return req.getRemoteAddr();
                }
            }
        } catch (Exception ignored) {}
        return "127.0.0.1";
    }
}
