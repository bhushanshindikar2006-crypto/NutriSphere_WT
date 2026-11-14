package com.nutrisphere.careteam.dto;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class BookAppointmentRequest {

    @NotNull(message = "Clinician user ID is required")
    private Long clinicianUserId;

    @NotNull(message = "Appointment date and time is required")
    @Future(message = "Appointment must be scheduled in the future")
    private LocalDateTime appointmentDate;

    @NotBlank(message = "Appointment type is required")
    private String appointmentType; // TELECONSULTATION, IN_PERSON, DIETARY_REVIEW, FOLLOW_UP

    private String reason;
    private String location;
}

