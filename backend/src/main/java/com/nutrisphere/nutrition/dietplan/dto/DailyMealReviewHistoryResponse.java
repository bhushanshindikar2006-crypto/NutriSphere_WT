package com.nutrisphere.nutrition.dietplan.dto;

import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DailyMealReviewHistoryResponse {
    private Long id;
    private Long dailyMealReviewId;
    private Long patientUserId;
    private LocalDate planDate;
    private String status;
    private Long reviewerUserId;
    private String reviewerRole;
    private String reviewerName;
    private String clinicalNotes;
    private String action;
    private LocalDateTime createdAt;
}

