package com.nutrisphere.careteam.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ClinicalInstructionDto {
    private Long id;
    private Long patientUserId;
    private Long authorUserId;
    private String authorName;
    private String authorRole;
    private String title;
    private String category;
    private String instructionDetails;
    private LocalDate relatedDate;
    private String relatedContext;
    private String priority;
    private LocalDateTime createdAt;
    private String source; // "INSTRUCTION", "DAILY_REVIEW", "CONSULTATION"
}

