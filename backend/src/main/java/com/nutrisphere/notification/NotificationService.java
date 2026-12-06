package com.nutrisphere.notification;

import com.nutrisphere.exception.ForbiddenException;
import com.nutrisphere.exception.ResourceNotFoundException;
import com.nutrisphere.notification.dto.*;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.concurrent.Executor;

@Service @RequiredArgsConstructor
public class NotificationService {
    private final NotificationRepository repo;

    @Autowired(required = false)
    @Qualifier("taskExecutor")
    private Executor taskExecutor;

    public void send(Long userId, NotificationType type, String title, String message) {
        send(userId, type, title, message, null, null);
    }

    public void send(Long userId, NotificationType type, String title, String message,
                     String refType, Long refId) {
        if (userId == null) return;
        Notification n = Notification.builder()
            .userId(userId).type(type != null ? type : NotificationType.GENERAL).title(title).message(message)
            .referenceType(refType).referenceId(refId).build();

        if (taskExecutor != null) {
            Runnable dispatch = () -> repo.save(n);
            if (TransactionSynchronizationManager.isSynchronizationActive() && TransactionSynchronizationManager.isActualTransactionActive()) {
                TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        taskExecutor.execute(dispatch);
                    }
                });
            } else {
                taskExecutor.execute(dispatch);
            }
        } else {
            repo.save(n);
        }
    }

    public void createNotification(Long userId, String typeStr, String title, String message, Long refId) {
        NotificationType type;
        try {
            type = NotificationType.valueOf(typeStr.toUpperCase());
        } catch (Exception e) {
            type = NotificationType.GENERAL;
        }
        send(userId, type, title, message, typeStr, refId);
    }

    public Page<NotificationResponse> getNotifications(Long userId, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        return repo.findByUserIdOrderByCreatedAtDesc(userId, PageRequest.of(safePage, safeSize))
            .map(this::toResponse);
    }

    public long getUnreadCount(Long userId) {
        return repo.countByUserIdAndReadFalse(userId);
    }

    @Transactional
    public void markRead(Long notifId, Long userId) {
        Notification n = repo.findById(notifId)
            .orElseThrow(() -> new ResourceNotFoundException("Notification", notifId));
        if (!n.getUserId().equals(userId)) {
            throw new ForbiddenException("Cannot modify another user's notification");
        }
        n.setRead(true);
        repo.save(n);
    }

    @Transactional
    public void markAllRead(Long userId) {
        repo.markAllReadForUser(userId);
    }

    @Transactional
    public void deleteNotification(Long notifId, Long userId) {
        Notification n = repo.findById(notifId)
            .orElseThrow(() -> new ResourceNotFoundException("Notification", notifId));
        if (!n.getUserId().equals(userId)) {
            throw new ForbiddenException("Cannot delete another user's notification");
        }
        repo.delete(n);
    }

    private NotificationResponse toResponse(Notification n) {
        NotificationResponse r = new NotificationResponse();
        r.setId(n.getId());
        r.setType(n.getType());
        r.setTitle(n.getTitle());
        r.setMessage(n.getMessage());
        r.setRead(n.isRead());
        r.setReferenceType(n.getReferenceType());
        r.setReferenceId(n.getReferenceId());
        r.setCreatedAt(n.getCreatedAt());
        return r;
    }
}
