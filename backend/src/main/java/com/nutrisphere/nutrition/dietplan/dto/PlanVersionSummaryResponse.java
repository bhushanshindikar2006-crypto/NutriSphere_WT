package com.nutrisphere.nutrition.dietplan.dto;

import com.nutrisphere.nutrition.dietplan.DietPlanStatus;
import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Builder
public class PlanVersionSummaryResponse {
    private Long id;
    private Integer version;
    private DietPlanStatus status;
    private String title;
    private LocalDateTime approvedAt;
    private Long approvedBy;
    private String approvedByName;
    private String approvedByRole;
    private String reviewComments;
    private LocalDateTime createdAt;
}

