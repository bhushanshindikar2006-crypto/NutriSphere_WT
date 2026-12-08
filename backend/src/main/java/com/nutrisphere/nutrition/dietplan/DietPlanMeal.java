package com.nutrisphere.nutrition.dietplan;

import com.nutrisphere.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name = "diet_plan_meals")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DietPlanMeal extends BaseEntity {
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "diet_plan_id", nullable = false)
    private DietPlan dietPlan;

    @Column(name = "meal_type", nullable = false)
    private String mealType;

    @Column(name = "meal_name")
    private String mealName;

    @Column(name = "scheduled_time")
    private String scheduledTime;

    @Column(name = "plan_date")
    private LocalDate planDate;

    @Column(name = "day_of_week")
    private String dayOfWeek;

    @Column(name = "notes", length = 500)
    private String notes;

    @Column(name = "cooking_instructions", columnDefinition = "TEXT")
    private String cookingInstructions;

    @Column(name = "tracking_status", length = 50, nullable = false)
    @Builder.Default
    private String trackingStatus = "PENDING"; // PENDING, COMPLETED, REPLACED, SKIPPED

    @Column(name = "is_eaten", nullable = false)
    @Builder.Default
    private boolean eaten = false;

    @Column(name = "actual_food", length = 255)
    private String actualFood;

    @Column(name = "deviation_reason", length = 500)
    private String deviationReason;

    @Column(name = "is_reviewed_by_dietitian", nullable = false)
    @Builder.Default
    private boolean reviewedByDietitian = false;

    @Column(name = "sort_order")
    private Integer sortOrder;

    @Column(name = "estimated_calories")
    private Double estimatedCalories;

    @Column(name = "clinical_suitability_explanation", length = 500)
    private String clinicalSuitabilityExplanation;
}
