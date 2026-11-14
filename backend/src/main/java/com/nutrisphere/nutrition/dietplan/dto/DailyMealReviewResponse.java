package com.nutrisphere.nutrition.dietplan.dto;

import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DailyMealReviewResponse {
    private Long id;
    private Long patientUserId;
    private Long dietPlanId;
    private LocalDate planDate;
    private String status; // PENDING, APPROVED, CHANGES_REQUESTED
    private Long reviewerUserId;
    private String reviewerRole;
    private String reviewerName;
    private String clinicalNotes;
    private LocalDateTime reviewedAt;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private List<DailyMealReviewHistoryResponse> history;
}

