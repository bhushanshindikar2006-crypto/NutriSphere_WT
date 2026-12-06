package com.nutrisphere.nutrition.dietplan;

import com.nutrisphere.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "meal_status_history")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class MealStatusHistory extends BaseEntity {

    @Column(name = "diet_plan_meal_id", nullable = false)
    private Long dietPlanMealId;

    @Column(name = "patient_user_id", nullable = false)
    private Long patientUserId;

    @Column(name = "previous_status", length = 50)
    private String previousStatus;

    @Column(name = "new_status", length = 50, nullable = false)
    private String newStatus;

    @Column(name = "actual_food", length = 500)
    private String actualFood;

    @Column(name = "reason", length = 500)
    private String reason;

    @Column(name = "changed_at", nullable = false)
    private LocalDateTime changedAt;
}
