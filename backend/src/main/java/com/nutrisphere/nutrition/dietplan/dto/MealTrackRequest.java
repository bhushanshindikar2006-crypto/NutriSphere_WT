package com.nutrisphere.nutrition.dietplan.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MealTrackRequest {
    private String trackingStatus; // COMPLETED, REPLACED, SKIPPED, UNLOGGED
    private String actualFood;
    private String deviationReason;
    private Double quantityG;
}

