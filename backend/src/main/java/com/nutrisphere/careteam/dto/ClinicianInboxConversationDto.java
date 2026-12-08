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
public class ClinicianInboxConversationDto {
    private Long patientUserId;
    private Long patientProfileId;
    private String patientName;
    private String patientEmail;
    private String lastMessage;
    private Long lastMessageSenderId;
    private String lastMessageSenderRole;
    private LocalDateTime lastSentAt;
    private long unreadCount;
    private int totalMessages;
}
