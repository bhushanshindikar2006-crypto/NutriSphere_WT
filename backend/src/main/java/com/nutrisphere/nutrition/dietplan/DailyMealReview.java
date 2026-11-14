package com.nutrisphere.nutrition.dietplan;

import com.nutrisphere.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "daily_meal_reviews")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DailyMealReview extends BaseEntity {

    @Column(name = "patient_user_id", nullable = false)
    private Long patientUserId;

    @Column(name = "diet_plan_id")
    private Long dietPlanId;

    @Column(name = "plan_date", nullable = false)
    private LocalDate planDate;

    @Column(name = "status", length = 50, nullable = false)
    @Builder.Default
    private String status = "PENDING"; // PENDING, APPROVED, CHANGES_REQUESTED

    @Column(name = "reviewer_user_id")
    private Long reviewerUserId;

    @Column(name = "reviewer_role", length = 50)
    private String reviewerRole; // DOCTOR, DIETITIAN, ADMIN

    @Column(name = "reviewer_name", length = 150)
    private String reviewerName;

    @Column(name = "clinical_notes", columnDefinition = "TEXT")
    private String clinicalNotes;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;
}

