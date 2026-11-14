package com.nutrisphere.nutrition.dietplan.dto;

import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DailyReviewActionRequest {
    private String status; // APPROVED, CHANGES_REQUESTED, or null if updating notes only
    private String clinicalNotes;
}

