package com.nutrisphere.careteam;

import com.nutrisphere.common.BaseEntity;
import com.nutrisphere.user.Role;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "chat_messages")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChatMessage extends BaseEntity {

    @Column(name = "patient_user_id", nullable = false)
    private Long patientUserId;

    @Column(name = "clinician_user_id", nullable = false)
    private Long clinicianUserId;

    @Column(name = "sender_user_id", nullable = false)
    private Long senderUserId;

    @Column(name = "recipient_user_id", nullable = false)
    private Long recipientUserId;

    @Enumerated(EnumType.STRING)
    @Column(name = "clinician_role", nullable = false)
    private Role clinicianRole;

    @Column(name = "content", nullable = false, length = 4000)
    private String content;

    @Column(name = "is_read")
    @Builder.Default
    private boolean read = false;

    @Column(name = "read_at")
    private LocalDateTime readAt;
}

