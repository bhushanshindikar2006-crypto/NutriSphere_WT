package com.nutrisphere.nutrition.dietplan.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CalendarMonthResponse {
    private int year;
    private int month;
    private List<CalendarDaySummary> days;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CalendarDaySummary {
        private LocalDate date;
        private boolean hasPlan;
        private Long dietPlanId;
        private String planStatus;
        private String dailyReviewStatus; // PENDING, APPROVED, CHANGES_REQUESTED
        private String trackingStatus; // COMPLETED, PARTIAL, PENDING, NONE
        private int mealCount;
        private int completedMealCount;
        private Double totalCalories;
        private Double totalProteinG;
        private Double totalCarbsG;
        private Double totalFatG;
        private Double totalFiberG;
    }
}

