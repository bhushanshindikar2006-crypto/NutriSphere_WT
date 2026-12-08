package com.nutrisphere.nutrition.dietplan.dto;

import com.nutrisphere.nutrition.dietplan.DietPlanStatus;
import com.nutrisphere.nutrition.dietplan.GenerationSource;
import lombok.Data;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class DietPlanResponse {
    private Long id;
    private Long patientUserId;
    private String patientName;
    private Long dietitianUserId;
    private String dietitianName;
    private Long doctorUserId;
    private String doctorName;
    private String title;
    private String description;
    private LocalDate startDate;
    private LocalDate endDate;
    private DietPlanStatus status;
    private Double targetCalories;
    private Double targetProteinG;
    private Double targetCarbsG;
    private Double targetFatG;
    private Double targetFiberG;
    private Double targetWaterMl;
    private String notes;
    private String generationModel;
    private String generationProvider;
    private GenerationSource generationSource;
    private PlanValidationReport validationReport;
    private Integer version;
    private String batchStatus;
    private String failedDates;
    private Long parentPlanId;
    private LocalDateTime approvedAt;
    private Long approvedBy;
    private String approvedByName;
    private String approvedByRole;
    private String reviewComments;
    private String doctorReviewStatus;
    private String doctorNotes;
    private String dietitianReviewStatus;
    private String dietitianNotes;
    private String reviewStatusMessage;
    private Integer daysGenerated;
    private Integer totalDays;
    private Integer currentBatch;
    private String lastGenerationError;
    private String generationMode;
    private Long assessmentId;
    private LocalDateTime createdAt;
    private List<DietPlanMealResponse> meals;
    private List<ClinicalReviewResponse> reviews;
    private List<PlanVersionSummaryResponse> availableVersions;
}
