package com.nutrisphere.nutrition.dietplan;

import com.nutrisphere.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "diet_plans")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DietPlan extends BaseEntity {
    @Column(name = "patient_user_id", nullable = false)
    private Long patientUserId;

    @Column(name = "dietitian_user_id")
    private Long dietitianUserId;

    @Column(name = "doctor_user_id")
    private Long doctorUserId;

    @Column(name = "title", nullable = false)
    private String title;

    @Column(name = "description", length = 1000)
    private String description;

    @Column(name = "start_date")
    private LocalDate startDate;

    @Column(name = "end_date")
    private LocalDate endDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    @Builder.Default
    private DietPlanStatus status = DietPlanStatus.DRAFT;

    @Column(name = "target_calories")
    private Double targetCalories;

    @Column(name = "target_protein_g")
    private Double targetProteinG;

    @Column(name = "target_carbs_g")
    private Double targetCarbsG;

    @Column(name = "target_fat_g")
    private Double targetFatG;

    @Column(name = "target_fiber_g")
    private Double targetFiberG;

    @Column(name = "target_water_ml")
    private Double targetWaterMl;

    @Column(name = "notes", length = 2000)
    private String notes;

    @Column(name = "generation_model", length = 100)
    private String generationModel;

    @Column(name = "generation_provider", length = 50)
    private String generationProvider;

    @Enumerated(EnumType.STRING)
    @Column(name = "generation_source", length = 30, nullable = false)
    @Builder.Default
    private GenerationSource generationSource = GenerationSource.RULE_BASED;

    @Column(name = "validation_report", columnDefinition = "TEXT")
    private String validationReport;

    @Column(name = "version", nullable = false)
    @Builder.Default
    private Integer version = 1;

    @Column(name = "batch_status", length = 50, nullable = false)
    @Builder.Default
    private String batchStatus = "COMPLETED";

    @Column(name = "failed_dates", columnDefinition = "TEXT")
    private String failedDates;

    @Column(name = "parent_plan_id")
    private Long parentPlanId;

    @Column(name = "approved_at")
    private LocalDateTime approvedAt;

    @Column(name = "approved_by")
    private Long approvedBy;

    @Column(name = "approved_by_role", length = 50)
    private String approvedByRole;

    @Column(name = "approved_by_name", length = 150)
    private String approvedByName;

    @Column(name = "review_comments", columnDefinition = "TEXT")
    private String reviewComments;

    @Column(name = "doctor_review_status", length = 50)
    private String doctorReviewStatus;

    @Column(name = "dietitian_review_status", length = 50)
    private String dietitianReviewStatus;

    @Column(name = "doctor_notes", columnDefinition = "TEXT")
    private String doctorNotes;

    @Column(name = "dietitian_notes", columnDefinition = "TEXT")
    private String dietitianNotes;

    @Column(name = "days_generated", nullable = false)
    @Builder.Default
    private Integer daysGenerated = 0;

    @Column(name = "total_days", nullable = false)
    @Builder.Default
    private Integer totalDays = 30;

    @Column(name = "current_batch", nullable = false)
    @Builder.Default
    private Integer currentBatch = 0;

    @Column(name = "last_generation_error", columnDefinition = "TEXT")
    private String lastGenerationError;

    @Column(name = "generation_mode", length = 30, nullable = false)
    @Builder.Default
    private String generationMode = "AI";

    @Column(name = "assessment_id")
    private Long assessmentId;
}
