package com.nutrisphere.privacy;

import com.nutrisphere.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.*;

@Entity
@Table(name = "user_consents")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class UserConsent extends BaseEntity {
    @Column(name = "user_id", nullable = false, unique = true)
    private Long userId;

    @Column(name = "share_labs_with_doctor", nullable = false)
    @Builder.Default
    private boolean shareLabsWithDoctor = true;

    @Column(name = "share_labs_with_dietitian", nullable = false)
    @Builder.Default
    private boolean shareLabsWithDietitian = true;

    @Column(name = "share_logs_with_hotel", nullable = false)
    @Builder.Default
    private boolean shareLogsWithHotel = false;

    @Column(name = "allow_ai_processing", nullable = false)
    @Builder.Default
    private boolean allowAiProcessing = true;

    @Column(name = "allow_email_reminders", nullable = false)
    @Builder.Default
    private boolean allowEmailReminders = true;
}
