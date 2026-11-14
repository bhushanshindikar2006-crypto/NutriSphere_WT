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
public class AppointmentDto {
    private Long id;
    private Long patientUserId;
    private String patientName;
    private Long clinicianUserId;
    private String clinicianName;
    private String clinicianRole;
    private String clinicianSpecialization;
    private String clinicianProfileImageUrl;
    private LocalDateTime appointmentDate;
    private String appointmentType;
    private String status;
    private String meetingLink;
    private String location;
    private String reason;
    private String clinicalNotes;
    private String cancellationReason;
    private LocalDateTime cancelledAt;
    private LocalDateTime createdAt;
}

