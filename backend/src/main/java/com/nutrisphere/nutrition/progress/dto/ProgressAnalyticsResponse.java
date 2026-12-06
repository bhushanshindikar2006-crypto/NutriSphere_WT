package com.nutrisphere.nutrition.progress.dto;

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
public class ProgressAnalyticsResponse {
    private LocalDate startDate;
    private LocalDate endDate;
    private int periodDays;

    // 1. Overview Statistics
    private Double avgDailyCalories;
    private Double avgDailyCaloriesPrev;
    private Double avgDailyProteinG;
    private Double avgDailyProteinGPrev;
    private Double mealAdherencePercent;
    private Double mealAdherencePercentPrev;
    private Double avgDailyWaterMl;
    private Double avgDailyWaterMlPrev;
    private Double latestWeightKg;
    private Double startingWeightKg;
    private Double weightChangeKg;
    private Double targetWeightKg; // clinician defined, null if not specified
    private String activitySummary;
    private Boolean hasActivityLogs;
    private Boolean hasTargets;
    private boolean hasPreviousPeriodData;

    // 2. Nutrition Trends (Daily time-series)
    private List<DailyTrendDto> dailyTrends;

    // 3. Meal Adherence Section
    private AdherenceAnalyticsDto adherence;

    // 4. Weight Tracking Section
    private WeightAnalyticsDto weight;

    // 5. Hydration Section
    private HydrationAnalyticsDto hydration;

    // 6. Macronutrient Distribution Section
    private MacroDistributionDto macroDistribution;

    // 7. Micronutrient Tracking Section
    private MicronutrientAnalyticsDto micronutrients;

    // 8. Additional Enhancements
    private WeeklyHealthSummaryDto weeklySummary;
    private NutritionGapAnalysisDto gapAnalysis;
    private List<ProgressMilestoneDto> milestones;
    private List<ClinicianReviewInsightDto> clinicianInsights;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DailyTrendDto {
        private LocalDate date;
        private String dayLabel; // e.g. "Nov 11"
        private String weekday;  // "Mon", "Tue"

        // Calories
        private Double targetCalories;
        private Double actualCalories;

        // Energy Expenditure & Activity
        private Double bmrCalories;
        private Double tdeeCalories;
        private Double activeBurnCalories;

        // Macronutrients (g)
        private Double targetProteinG;
        private Double actualProteinG;
        private Double targetCarbsG;
        private Double actualCarbsG;
        private Double targetFatG;
        private Double actualFatG;
        private Double targetFiberG;
        private Double actualFiberG;

        // Hydration (ml)
        private Double targetWaterMl;
        private Double actualWaterMl;

        // Micronutrients
        private Double targetIronMg;
        private Double actualIronMg;
        private Double targetCalciumMg;
        private Double actualCalciumMg;

        // Meal counts
        private int mealsScheduled;
        private int mealsEaten;
        private int mealsReplaced;
        private int mealsSkipped;
        private int mealsPending;
        private Double adherencePercent;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AdherenceAnalyticsDto {
        private int totalScheduled;
        private int totalEaten;
        private int totalReplaced;
        private int totalSkipped;
        private int totalPending;
        private Double overallAdherencePercent;

        private MealTypeAdherenceDto breakfast;
        private MealTypeAdherenceDto lunch;
        private MealTypeAdherenceDto dinner;
        private MealTypeAdherenceDto snacks;

        private List<PeriodMetricDto> weeklyTrend;
        private List<PeriodMetricDto> monthlyTrend;
        private List<HeatmapDayDto> heatmap;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MealTypeAdherenceDto {
        private String label;
        private int scheduled;
        private int eaten;
        private int skipped;
        private int replaced;
        private int pending;
        private Double adherencePercent;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class HeatmapDayDto {
        private LocalDate date;
        private int scheduled;
        private int eaten;
        private int skipped;
        private int replaced;
        private int pending;
        private Double calories;
        private Double waterMl;
        private Double adherencePercent;
        private String level; // "COMPLETED" (100%), "PARTIAL" (50-99%), "LOW" (<50%), "REST", "UNLOGGED"
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class WeightAnalyticsDto {
        private Double currentWeightKg;
        private Double startingWeightKg;
        private Double targetWeightKg; // null if not set by clinician
        private Double weeklyChangeKg; // difference over last 7 days
        private Double monthlyChangeKg; // difference over last 30 days
        private Double periodChangeKg; // difference across selected filter period
        private List<MeasurementResponse> entries;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class HydrationAnalyticsDto {
        private Double targetWaterMl;
        private Double avgDailyWaterMl;
        private Double totalWaterMl;
        private int daysLogged;
        private Double targetCompliancePercent; // % of days reaching water target
        private List<PeriodMetricDto> weeklyTrend;
        private List<PeriodMetricDto> monthlyTrend;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MacroDistributionDto {
        // Percentage of total actual calories: (macro grams * factor / total macro kcal) * 100
        private Double proteinCaloriePercent;
        private Double carbsCaloriePercent;
        private Double fatCaloriePercent;

        // Daily average actual intake in grams
        private Double avgProteinG;
        private Double avgCarbsG;
        private Double avgFatG;
        private Double avgFiberG;

        // Prescribed daily targets in grams
        private Double targetProteinG;
        private Double targetCarbsG;
        private Double targetFatG;
        private Double targetFiberG;

        // Percentage of target achieved: (avgActual / target) * 100
        private Double proteinTargetAchievedPercent;
        private Double carbsTargetAchievedPercent;
        private Double fatTargetAchievedPercent;
        private Double fiberTargetAchievedPercent;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MicronutrientAnalyticsDto {
        private Double avgDailyIronMg;
        private Double targetIronMg;
        private Double ironTargetAchievedPercent;

        private Double avgDailyCalciumMg;
        private Double targetCalciumMg;
        private Double calciumTargetAchievedPercent;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PeriodMetricDto {
        private String label; // "Week 1", "Nov 2026", etc.
        private String startDate;
        private String endDate;
        private Double value;
        private Double target;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class WeeklyHealthSummaryDto {
        private Double avgCalories;
        private Double targetCalories;
        private Double avgProteinG;
        private Double targetProteinG;
        private Double mealAdherencePercent;
        private Double avgWaterMl;
        private Double targetWaterMl;
        private Double weightChangeKg;
        private String periodLabel;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class NutritionGapAnalysisDto {
        private String periodLabel;
        private List<NutrientGapDto> belowTarget;
        private List<NutrientGapDto> onTarget;
        private List<NutrientGapDto> aboveTarget;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class NutrientGapDto {
        private String nutrient;
        private Double actualAvg;
        private Double target;
        private String unit;
        private Double percentOfTarget;
        private String status; // "BELOW", "OPTIMAL", "ABOVE"
        private String clinicalInsight;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProgressMilestoneDto {
        private String id;
        private String title;
        private String description;
        private String achievementDate;
        private boolean achieved;
        private String category; // "LOGGING", "WEIGHT", "HYDRATION", "CLINICAL"
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ClinicianReviewInsightDto {
        private Long id;
        private LocalDate planDate;
        private String reviewerName;
        private String reviewerRole;
        private String status;
        private String clinicalNotes;
        private String reviewedAt;
    }
}
