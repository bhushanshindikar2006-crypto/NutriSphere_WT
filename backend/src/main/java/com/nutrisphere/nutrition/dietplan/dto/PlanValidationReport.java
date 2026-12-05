package com.nutrisphere.nutrition.dietplan.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class PlanValidationReport {
    private String overallStatus; // PASSED, PASSED_WITH_FALLBACKS, WARNINGS
    private String primarySource; // AI or RULE_BASED
    private String fallbackReason;
    private int totalDays;
    private int passedDays;
    private int aiRegeneratedDays;
    private int ruleBasedFallbackDays;
    private int warningDays;

    private double calorieTolerancePct;
    private double proteinTolerancePct;
    private double carbsTolerancePct;
    private double fatTolerancePct;
    private int noRepeatWindowDays;

    @Builder.Default
    private List<String> detectedConditions = new ArrayList<>();

    @Builder.Default
    private List<String> enforcedAllergens = new ArrayList<>();

    @Builder.Default
    private List<String> globalWarnings = new ArrayList<>();

    @Builder.Default
    private List<DayValidationResult> dayReports = new ArrayList<>();

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class DayValidationResult {
        private String date;
        private String daySource; // AI or RULE_BASED
        private String status; // PASSED, PASSED_AFTER_RETRY, REPLACED_WITH_RULE_BASED, PASSED_WITH_WARNINGS
        private int regenerationAttempts;

        private double actualCalories;
        private double targetCalories;
        private double actualProteinG;
        private double targetProteinG;
        private double actualCarbsG;
        private double targetCarbsG;
        private double actualFatG;
        private double targetFatG;
        private double actualFiberG;
        private double actualSodiumMg;

        @Builder.Default
        private List<String> violationsResolved = new ArrayList<>();

        @Builder.Default
        private List<String> residualWarnings = new ArrayList<>();
    }
}
