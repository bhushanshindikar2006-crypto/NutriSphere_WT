package com.nutrisphere.clinical.assessment;

import com.nutrisphere.medical.laboratory.dto.LabFindingDto;
import com.nutrisphere.medical.laboratory.dto.LongitudinalComparisonResponse;
import com.nutrisphere.nutrition.requirements.dto.RequirementResponse;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UnifiedHealthAssessmentResponse {
    private Long assessmentId;
    private Long patientUserId;
    private String patientName;
    private String assessmentStatus; // COMPLETE, INCOMPLETE_PROFILE, NEEDS_CLINICAL_REVIEW
    private boolean profileComplete;
    private boolean readyForDietPlanGeneration;
    private List<String> missingCriticalFields;
    private LocalDateTime assessedAt;

    // 11 Module-3 Required Outputs
    private String patientHealthSummary;
    private List<String> confirmedMedicalConditions;
    private List<LabFindingDto> relevantLaboratoryFindings;
    private List<String> potentialNutritionalConcerns;
    private List<String> knownAllergies;
    private List<String> dietaryRestrictions;
    private List<String> recommendedFoodCategories;
    private List<String> foodCategoriesRequiringCaution;
    private RequirementResponse nutritionalRequirements;
    private List<String> missingClinicalInformation;
    private List<String> itemsRequiringClinicianReview;

    // Additional Traceable Source Metadata & Safety Signals
    private List<String> conflictAlerts;
    private String unconfirmedReportsWarning;
    private int confirmedReportCount;
    private int unconfirmedReportCount;
    private List<LongitudinalComparisonResponse.BiomarkerComparison> longitudinalLabTrends;
    private Map<String, Object> personalAndMedicalSource;
    private Map<String, Object> lifestyleAndDietarySource;
}
