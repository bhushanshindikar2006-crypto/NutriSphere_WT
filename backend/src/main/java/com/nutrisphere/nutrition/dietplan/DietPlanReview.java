package com.nutrisphere.nutrition.dietplan;

import com.nutrisphere.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "diet_plan_reviews")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DietPlanReview extends BaseEntity {

    @Column(name = "diet_plan_id", nullable = false)
    private Long dietPlanId;

    @Column(name = "plan_version", nullable = false)
    @Builder.Default
    private Integer planVersion = 1;

    @Column(name = "patient_user_id", nullable = false)
    private Long patientUserId;

    @Column(name = "reviewer_user_id", nullable = false)
    private Long reviewerUserId;

    @Column(name = "reviewer_role", length = 50, nullable = false)
    private String reviewerRole; // DOCTOR, DIETITIAN, ADMIN

    @Column(name = "reviewer_name", length = 150, nullable = false)
    private String reviewerName;

    @Column(name = "review_status", length = 50, nullable = false)
    private String reviewStatus; // UNDER_REVIEW, APPROVED, CHANGES_REQUESTED, REJECTED, NOTE_ADDED, MODIFIED

    @Column(name = "comments", columnDefinition = "TEXT")
    private String comments;
}

