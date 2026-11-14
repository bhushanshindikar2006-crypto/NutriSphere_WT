package com.nutrisphere.nutrition.dietplan.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ClinicalReviewRequest {
    @NotBlank(message = "Action is required (APPROVE, REQUEST_CHANGES, REJECT, UNDER_REVIEW, ADD_NOTE)")
    private String action; // APPROVE, REQUEST_CHANGES, REJECT, UNDER_REVIEW, ADD_NOTE
    private String comments;
}

