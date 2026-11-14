package com.nutrisphere.careteam.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChatMessageDto {
    private Long id;
    private Long patientUserId;
    private Long clinicianUserId;
    private Long senderUserId;
    private String senderName;
    private String senderRole;
    private Long recipientUserId;
    private String recipientName;
    private String content;
    private boolean isRead;
    private LocalDateTime readAt;
    private LocalDateTime sentAt;
    private boolean isFromCurrentUser;
}

