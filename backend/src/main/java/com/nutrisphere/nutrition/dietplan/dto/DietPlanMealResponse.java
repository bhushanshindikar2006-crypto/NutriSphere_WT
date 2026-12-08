package com.nutrisphere.nutrition.dietplan.dto;

import lombok.Data;
import java.time.LocalDate;
import java.util.List;

@Data
public class DietPlanMealResponse {
    private Long id;
    private String mealType;
    private String mealName;
    private String scheduledTime;
    private LocalDate planDate;
    private String dayOfWeek;
    private String notes;
    private String cookingInstructions;
    private String trackingStatus;
    private boolean eaten;
    private String actualFood;
    private String deviationReason;
    private boolean reviewedByDietitian;
    private Integer sortOrder;
    private Double estimatedCalories;
    private String clinicalSuitabilityExplanation;
    private List<MealItemResponse> items;
    private Double totalCalories;
    private Double totalProteinG;
    private Double totalCarbsG;
    private Double totalFatG;
    private Double totalFiberG;
    private Double totalSodiumMg;
}
