package com.nutrisphere.nutrition.dietplan.dto;

import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Builder
public class ClinicalReviewResponse {
    private Long id;
    private Long dietPlanId;
    private Integer planVersion;
    private Long reviewerUserId;
    private String reviewerRole;
    private String reviewerName;
    private String reviewStatus;
    private String comments;
    private LocalDateTime createdAt;
}

