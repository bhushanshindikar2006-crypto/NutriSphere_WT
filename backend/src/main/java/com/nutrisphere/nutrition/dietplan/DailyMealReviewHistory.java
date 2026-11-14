package com.nutrisphere.nutrition.dietplan;

import com.nutrisphere.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name = "daily_meal_review_history")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DailyMealReviewHistory extends BaseEntity {

    @Column(name = "daily_meal_review_id", nullable = false)
    private Long dailyMealReviewId;

    @Column(name = "patient_user_id", nullable = false)
    private Long patientUserId;

    @Column(name = "plan_date", nullable = false)
    private LocalDate planDate;

    @Column(name = "status", length = 50, nullable = false)
    private String status; // PENDING, APPROVED, CHANGES_REQUESTED

    @Column(name = "reviewer_user_id", nullable = false)
    private Long reviewerUserId;

    @Column(name = "reviewer_role", length = 50, nullable = false)
    private String reviewerRole; // DOCTOR, DIETITIAN, ADMIN

    @Column(name = "reviewer_name", length = 150, nullable = false)
    private String reviewerName;

    @Column(name = "clinical_notes", columnDefinition = "TEXT")
    private String clinicalNotes;

    @Column(name = "action", length = 50, nullable = false)
    private String action; // APPROVED, CHANGES_REQUESTED, NOTES_UPDATED
}

