package com.nutrisphere.careteam.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;

@Data
public class CreateInstructionRequest {

    @NotNull(message = "Patient user ID is required")
    private Long patientUserId;

    @NotBlank(message = "Title is required")
    private String title;

    private String category; // DIETARY_PRECAUTION, MEDICATION_GUIDELINE, LIFESTYLE, GENERAL

    @NotBlank(message = "Instruction details are required")
    private String instructionDetails;

    private LocalDate relatedDate;
    private String relatedContext;
    private String priority; // NORMAL, HIGH, URGENT
}

