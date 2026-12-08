package com.nutrisphere.clinical.assessment;

import com.nutrisphere.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "patient_health_assessments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PatientHealthAssessment extends BaseEntity {

    @Column(name = "patient_user_id", nullable = false)
    private Long patientUserId;

    @Column(name = "assessed_by_user_id")
    private Long assessedByUserId;

    @Column(name = "assessment_status", length = 40, nullable = false)
    @Builder.Default
    private String assessmentStatus = "COMPLETE";

    @Column(name = "profile_complete", nullable = false)
    @Builder.Default
    private boolean profileComplete = false;

    @Column(name = "ready_for_diet_plan", nullable = false)
    @Builder.Default
    private boolean readyForDietPlan = false;

    @Column(name = "patient_health_summary", columnDefinition = "TEXT")
    private String patientHealthSummary;

    @Column(name = "confirmed_conditions_json", columnDefinition = "TEXT")
    private String confirmedConditionsJson;

    @Column(name = "relevant_lab_findings_json", columnDefinition = "TEXT")
    private String relevantLabFindingsJson;

    @Column(name = "nutritional_concerns_json", columnDefinition = "TEXT")
    private String nutritionalConcernsJson;

    @Column(name = "known_allergies_json", columnDefinition = "TEXT")
    private String knownAllergiesJson;

    @Column(name = "dietary_restrictions_json", columnDefinition = "TEXT")
    private String dietaryRestrictionsJson;

    @Column(name = "recommended_categories_json", columnDefinition = "TEXT")
    private String recommendedCategoriesJson;

    @Column(name = "caution_categories_json", columnDefinition = "TEXT")
    private String cautionCategoriesJson;

    @Column(name = "missing_information_json", columnDefinition = "TEXT")
    private String missingInformationJson;

    @Column(name = "clinician_review_items_json", columnDefinition = "TEXT")
    private String clinicianReviewItemsJson;

    @Column(name = "conflict_alerts_json", columnDefinition = "TEXT")
    private String conflictAlertsJson;

    @Column(name = "requirements_json", columnDefinition = "TEXT")
    private String requirementsJson;

    @Column(name = "source_snapshot_json", columnDefinition = "TEXT")
    private String sourceSnapshotJson;
}
