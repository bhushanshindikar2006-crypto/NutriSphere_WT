package com.nutrisphere.careteam;

import com.nutrisphere.common.BaseEntity;
import com.nutrisphere.user.Role;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "appointments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Appointment extends BaseEntity {

    @Column(name = "patient_user_id", nullable = false)
    private Long patientUserId;

    @Column(name = "clinician_user_id", nullable = false)
    private Long clinicianUserId;

    @Enumerated(EnumType.STRING)
    @Column(name = "clinician_role", nullable = false)
    private Role clinicianRole;

    @Column(name = "appointment_date", nullable = false)
    private LocalDateTime appointmentDate;

    @Column(name = "appointment_type", nullable = false, length = 100)
    private String appointmentType; // TELECONSULTATION, IN_PERSON, DIETARY_REVIEW, FOLLOW_UP

    @Column(name = "status", nullable = false, length = 50)
    @Builder.Default
    private String status = "UPCOMING"; // UPCOMING, COMPLETED, CANCELLED

    @Column(name = "meeting_link", length = 500)
    private String meetingLink;

    @Column(name = "location", length = 500)
    private String location;

    @Column(name = "reason", length = 1000)
    private String reason;

    @Column(name = "clinical_notes", length = 2000)
    private String clinicalNotes;

    @Column(name = "cancellation_reason", length = 500)
    private String cancellationReason;

    @Column(name = "cancelled_at")
    private LocalDateTime cancelledAt;
}

