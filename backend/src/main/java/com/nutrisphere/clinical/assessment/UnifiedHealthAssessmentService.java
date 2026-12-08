package com.nutrisphere.clinical.assessment;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.nutrisphere.careteam.ClinicalInstructionRepository;
import com.nutrisphere.common.enums.Gender;
import com.nutrisphere.exception.ResourceNotFoundException;
import com.nutrisphere.medical.condition.PatientConditionRepository;
import com.nutrisphere.medical.consultation.Consultation;
import com.nutrisphere.medical.consultation.ConsultationRepository;
import com.nutrisphere.medical.laboratory.*;
import com.nutrisphere.medical.laboratory.dto.LabFindingDto;
import com.nutrisphere.medical.laboratory.dto.LongitudinalComparisonResponse;
import com.nutrisphere.nutrition.requirements.RequirementService;
import com.nutrisphere.nutrition.requirements.dto.RequirementResponse;
import com.nutrisphere.nutrition.safety.AllergenSafetyService;
import com.nutrisphere.patient.PatientMapper;
import com.nutrisphere.patient.PatientProfile;
import com.nutrisphere.patient.PatientRepository;
import com.nutrisphere.patient.dto.PatientProfileResponse;
import com.nutrisphere.user.User;
import com.nutrisphere.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class UnifiedHealthAssessmentService {

    private final UserRepository userRepo;
    private final PatientRepository patientRepo;
    private final PatientMapper patientMapper;
    private final PatientConditionRepository conditionRepo;
    private final LaboratoryReportRepository labReportRepo;
    private final LaboratoryValueRepository labValueRepo;
    private final LaboratoryService labService;
    private final StructuredLabAnalyzer labAnalyzer;
    private final ConsultationRepository consultationRepo;
    private final RequirementService requirementService;
    private final AllergenSafetyService allergenSafetyService;
    private final PatientHealthAssessmentRepository assessmentRepo;

    @Autowired(required = false)
    private ClinicalInstructionRepository clinicalInstructionRepo;

    private final ObjectMapper mapper = new ObjectMapper().registerModule(new JavaTimeModule());

    @Transactional
    public UnifiedHealthAssessmentResponse generateAndSaveAssessment(Long patientUserId, Long assessedByUserId) {
        User patientUser = userRepo.findById(patientUserId)
            .orElseThrow(() -> new ResourceNotFoundException("Patient", patientUserId));
        PatientProfile profile = patientRepo.findByUserId(patientUserId)
            .orElseGet(() -> PatientProfile.builder().user(patientUser).build());
        PatientProfileResponse profDto = patientMapper.toResponse(profile);

        // SOURCE 1: Personal, Medical History & Previous Consultations
        List<String> confirmedConditions = collectConditions(profile, patientUserId);
        List<Consultation> consultations = consultationRepo != null
            ? consultationRepo.findByPatientUserIdOrderByConsultationDateDesc(patientUserId)
            : Collections.emptyList();
        List<String> consultationNotes = consultations.stream()
            .limit(5)
            .map(c -> (c.getConsultationDate() != null ? c.getConsultationDate().toLocalDate() + ": " : "")
                + (c.getDiagnosis() != null && !c.getDiagnosis().isBlank() ? c.getDiagnosis() : "Consultation")
                + (c.getClinicalNotes() != null && !c.getClinicalNotes().isBlank() ? " — " + c.getClinicalNotes() : ""))
            .toList();

        List<String> clinicianInstructions = clinicalInstructionRepo != null
            ? clinicalInstructionRepo.findByPatientUserIdOrderByCreatedAtDesc(patientUserId).stream()
                .limit(5)
                .map(ci -> ci.getTitle() + ": " + ci.getInstructionDetails())
                .toList()
            : Collections.emptyList();

        // SOURCE 2: Confirmed Laboratory Reports & Longitudinal Trends
        List<LaboratoryReport> reports = labReportRepo.findByPatientUserIdOrderByReportDateDesc(patientUserId);
        List<LabFindingDto> relevantLabFindings = new ArrayList<>();
        int confirmedReportCount = 0;
        int unconfirmedReportCount = 0;
        List<String> pendingReportTitles = new ArrayList<>();

        Gender sexForRef = profile.getGender() != null ? profile.getGender() : Gender.OTHER;
        for (LaboratoryReport rep : reports) {
            List<LaboratoryValue> vals = labValueRepo.findByReportId(rep.getId());
            long confirmedCount = vals.stream().filter(LaboratoryValue::isConfirmed).count();
            long unconfirmedCount = vals.stream().filter(v -> !v.isConfirmed()).count();
            if (confirmedCount > 0 || "CONFIRMED".equalsIgnoreCase(rep.getExtractionStatus()) || "VERIFIED".equalsIgnoreCase(rep.getStatus())) {
                confirmedReportCount++;
                relevantLabFindings.addAll(labAnalyzer.analyzeValues(vals, sexForRef));
            }
            if (unconfirmedCount > 0 || "PENDING_CONFIRMATION".equalsIgnoreCase(rep.getExtractionStatus())) {
                unconfirmedReportCount++;
                pendingReportTitles.add(rep.getTitle() != null ? rep.getTitle() : "Report #" + rep.getId());
            }
        }

        String unconfirmedWarning = unconfirmedReportCount > 0
            ? unconfirmedReportCount + " blood report(s) contain unconfirmed extracted values ("
                + String.join(", ", pendingReportTitles)
                + "). Unconfirmed extractions are excluded from clinical calculations until verified."
            : null;

        LongitudinalComparisonResponse longitudinal = null;
        try {
            longitudinal = labService.getLongitudinalComparison(patientUserId);
        } catch (Exception e) {
            log.debug("Longitudinal comparison unavailable for patient {}: {}", patientUserId, e.getMessage());
        }

        // SOURCE 3: Lifestyle & Dietary Habits
        String dietPref = profile.getDietaryPreference() != null && !profile.getDietaryPreference().isBlank()
            ? profile.getDietaryPreference() : null;
        List<String> knownAllergies = new ArrayList<>();
        if (profile.getAllergies() != null && !profile.getAllergies().isBlank()) {
            var parsed = allergenSafetyService.parsePatientAllergies(profile.getAllergies());
            parsed.getAllergenIds().forEach(a -> knownAllergies.add(a.toUpperCase(Locale.ROOT)));
            parsed.getUnparseableTokens().forEach(t -> knownAllergies.add(t + " (Custom — verify clinically)"));
        }

        // Personalized Requirements Calculation (Module 4 integration)
        RequirementResponse requirements = requirementService.getDetailedForPatient(patientUserId);

        // Synthesize Concerns, Food Categories, Restrictions, Missing Info, Conflicts & Clinician Review Items
        List<String> nutritionalConcerns = new ArrayList<>();
        List<String> dietaryRestrictions = new ArrayList<>();
        List<String> recommendedCategories = new ArrayList<>();
        List<String> cautionCategories = new ArrayList<>();
        List<String> missingInfo = new ArrayList<>();
        List<String> clinicianReviewItems = new ArrayList<>();
        List<String> conflictAlerts = new ArrayList<>();

        if (profile.getDietaryRestrictions() != null && !profile.getDietaryRestrictions().isBlank()) {
            dietaryRestrictions.add("Profile / clinician restriction: " + profile.getDietaryRestrictions().trim());
        }
        if (dietPref != null) {
            dietaryRestrictions.add("Dietary pattern: " + dietPref);
        }
        if (profile.getDiabetesType() != null && !profile.getDiabetesType().isBlank()) {
            dietaryRestrictions.add("Diabetes type recorded: " + profile.getDiabetesType());
        }
        if (!knownAllergies.isEmpty()) {
            dietaryRestrictions.add("Strict allergen exclusion: " + String.join(", ", knownAllergies));
            cautionCategories.add("All foods and cross-reactive ingredients containing: " + String.join(", ", knownAllergies));
        }

        String joinedConds = String.join(" ", confirmedConditions).toLowerCase(Locale.ROOT);
        boolean hasDiabetes = joinedConds.contains("diabetes") || hasLabAbnormal(relevantLabFindings, "hba1c", "glucose", "sugar");
        boolean hasAnaemia = joinedConds.contains("anaemia") || joinedConds.contains("anemia")
            || hasLabAbnormal(relevantLabFindings, "hemoglobin", "haemoglobin", "iron", "ferritin");
        boolean hasKidney = joinedConds.contains("kidney") || joinedConds.contains("ckd") || joinedConds.contains("renal")
            || hasLabAbnormal(relevantLabFindings, "creatinine", "urea", "egfr");
        boolean hasHypertension = joinedConds.contains("hypertension") || joinedConds.contains("blood pressure");
        boolean hasThyroid = joinedConds.contains("thyroid") || hasLabAbnormal(relevantLabFindings, "tsh");
        boolean hasLipids = joinedConds.contains("cholesterol") || joinedConds.contains("lipid")
            || hasLabAbnormal(relevantLabFindings, "ldl", "cholesterol", "triglyceride");

        if (hasDiabetes) {
            nutritionalConcerns.add("Glycemic regulation requires balanced carbohydrate distribution, soluble fibre, and avoiding refined sugars (traceable to condition/confirmed HbA1c or glucose findings).");
            recommendedCategories.addAll(List.of("Low-GI whole millets & pulses (moong dal, jowar, bajra)", "High-fibre non-starchy Indian sabzis & methi seeds"));
            cautionCategories.add("Refined flour (maida), added sugars, jaggery/honey sweets, sugar-sweetened beverages");
            clinicianReviewItems.add("Verify diabetes carbohydrate exchange targets and medication-meal timing ("
                + (profile.getCurrentMedications() != null ? profile.getCurrentMedications() : "medications not listed") + ").");
        }
        if (hasAnaemia) {
            nutritionalConcerns.add("Confirmed haemoglobin/iron or B12/folate status warrants bioavailable iron + Vitamin C pairing (and B12 monitoring if vegetarian).");
            recommendedCategories.addAll(List.of("Iron-rich dals, black chana, garden cress/moringa paired with Vitamin C (amla/lemon)",
                "Folate-rich greens (when not renally restricted) & dairy/fortified B12 sources per dietary preference"));
            cautionCategories.add("Drinking tea/coffee directly with iron-rich main meals (inhibits non-heme iron absorption)");
        }
        if (hasKidney) {
            nutritionalConcerns.add("Kidney/renal findings detected — generic high-protein regimens must NOT be applied; potassium/phosphorus/fluid require clinician approval.");
            cautionCategories.add("High-potassium/phosphorus foods, pickles/salted snacks, and unmonitored protein supplements pending clinician limits");
            clinicianReviewItems.add("MANDATORY RENAL REVIEW: Confirm safe protein (g/kg), sodium, potassium, phosphorus, and fluid targets based on confirmed eGFR/creatinine.");
        }
        if (hasHypertension) {
            nutritionalConcerns.add("Blood pressure management requires sodium moderation (<"
                + (requirements.getSodium() != null ? Math.round(requirements.getSodium()) : 2000) + " mg/day).");
            cautionCategories.add("Pickles (achaar), papad, namkeen, packaged chips, and soy sauce");
        }
        if (hasThyroid) {
            nutritionalConcerns.add("Thyroid profile requires iodized salt consistency, selenium/zinc adequacy, and spacing goitrogens/soy from thyroid medication.");
        }
        if (hasLipids) {
            nutritionalConcerns.add("Lipid panel shows elevated lipid risk — prioritize soluble fibre, MUFA/omega-3 fats, and limit saturated fats.");
            cautionCategories.add("Deep-fried snacks, excess ghee/butter/malai, trans-fat bakery items");
        }

        if (hasDiabetes && hasKidney) {
            String conflict = "CONDITION CONFLICT: Diabetes recommends higher-fibre legumes & potassium-rich vegetables, whereas Kidney disease may restrict potassium/phosphorus/protein — clinician reconciliation required before finalizing meals.";
            conflictAlerts.add(conflict);
            clinicianReviewItems.add(conflict);
        }
        if (hasAnaemia && hasKidney) {
            String conflict = "CONDITION CONFLICT: Plant iron sources (spinach/rajma/lentils) are high in potassium/phosphorus — clinician verification needed before selecting renal-safe iron sources.";
            conflictAlerts.add(conflict);
            clinicianReviewItems.add(conflict);
        }
        if (profile.getFoodsDisliked() != null && !profile.getFoodsDisliked().isBlank()) {
            cautionCategories.add("Patient dislikes / avoids: " + profile.getFoodsDisliked());
        }
        if (recommendedCategories.isEmpty()) {
            recommendedCategories.add("Balanced seasonal Indian thali meals aligned with ICMR-NIN 2020 targets");
        }

        // Missing Information Checklist
        List<String> missingCritical = profDto.getMissingCriticalFields() != null
            ? new ArrayList<>(profDto.getMissingCriticalFields()) : new ArrayList<>();
        missingInfo.addAll(missingCritical);
        if (profDto.getMissingRecommendedFields() != null) {
            missingInfo.addAll(profDto.getMissingRecommendedFields());
        }
        if (reports.isEmpty()) {
            missingInfo.add("No blood reports uploaded yet — glycemic, lipid, micronutrient, and renal customization cannot be confirmed from lab markers.");
        } else if (confirmedReportCount == 0) {
            missingInfo.add("Uploaded blood report values are not yet confirmed — confirm values before using lab markers in meal planning.");
        }
        if (unconfirmedWarning != null) {
            clinicianReviewItems.add(unconfirmedWarning);
        }

        for (LabFindingDto finding : relevantLabFindings) {
            if ("CRITICAL".equals(finding.getSeverity()) || "HIGH".equals(finding.getSeverity()) || "DEFICIENCY".equals(finding.getSeverity())) {
                clinicianReviewItems.add("Confirmed lab finding outside range: " + finding.getParameterName()
                    + " = " + finding.getMeasuredValue() + " " + finding.getUnit() + " (" + finding.getSeverity() + ")");
            }
        }

        boolean profileComplete = profDto.isProfileComplete();
        boolean readyForPlan = profileComplete;
        String status = !profileComplete
            ? "INCOMPLETE_PROFILE"
            : (!clinicianReviewItems.isEmpty() || !conflictAlerts.isEmpty() ? "NEEDS_CLINICAL_REVIEW" : "COMPLETE");

        String summary = buildSummary(patientUser, profDto, confirmedConditions, relevantLabFindings, reports.size(), missingCritical);

        Map<String, Object> source1 = new LinkedHashMap<>();
        source1.put("fullName", patientUser.getFullName());
        source1.put("ageYears", profDto.getAge());
        source1.put("gender", profDto.getGender());
        source1.put("heightCm", profDto.getHeightCm());
        source1.put("weightKg", profDto.getWeightKg());
        source1.put("bmi", profDto.getBmi());
        source1.put("location", profDto.getAddress());
        source1.put("phone", profDto.getPhoneNumber());
        source1.put("medications", profile.getCurrentMedications());
        source1.put("surgeries", profile.getPreviousSurgeries());
        source1.put("familyHistory", profile.getFamilyMedicalHistory());
        source1.put("consultations", consultationNotes);
        source1.put("clinicianInstructions", clinicianInstructions);

        Map<String, Object> source3 = new LinkedHashMap<>();
        source3.put("dietaryPreference", dietPref);
        source3.put("regionalFoodPreferences", profile.getRegionalFoodPreferences());
        source3.put("foodsLiked", profile.getFoodsLiked());
        source3.put("foodsDisliked", profile.getFoodsDisliked());
        source3.put("foodIntolerances", profile.getFoodIntolerances());
        source3.put("mealTimings", profile.getMealTimings());
        source3.put("mealsPerDay", profile.getMealsPerDay());
        source3.put("typicalFoodIntake", profile.getTypicalFoodIntake());
        source3.put("activityLevel", profDto.getActivityLevel());
        source3.put("sleepRoutine", profile.getSleepRoutine());
        source3.put("workSchedule", profile.getWorkSchedule());
        source3.put("cookingPreferences", profile.getCookingPreferences());
        source3.put("waterIntakeLiters", profile.getCurrentWaterIntakeLiters());

        PatientHealthAssessment saved = assessmentRepo.save(PatientHealthAssessment.builder()
            .patientUserId(patientUserId)
            .assessedByUserId(assessedByUserId != null ? assessedByUserId : patientUserId)
            .assessmentStatus(status)
            .profileComplete(profileComplete)
            .readyForDietPlan(readyForPlan)
            .patientHealthSummary(summary)
            .confirmedConditionsJson(toJson(confirmedConditions))
            .relevantLabFindingsJson(toJson(relevantLabFindings))
            .nutritionalConcernsJson(toJson(nutritionalConcerns))
            .knownAllergiesJson(toJson(knownAllergies))
            .dietaryRestrictionsJson(toJson(dietaryRestrictions))
            .recommendedCategoriesJson(toJson(recommendedCategories))
            .cautionCategoriesJson(toJson(cautionCategories))
            .missingInformationJson(toJson(missingInfo))
            .clinicianReviewItemsJson(toJson(clinicianReviewItems))
            .conflictAlertsJson(toJson(conflictAlerts))
            .requirementsJson(toJson(requirements))
            .sourceSnapshotJson(toJson(Map.of("personalAndMedical", source1, "lifestyleAndDietary", source3)))
            .build());

        return UnifiedHealthAssessmentResponse.builder()
            .assessmentId(saved.getId())
            .patientUserId(patientUserId)
            .patientName(patientUser.getFullName())
            .assessmentStatus(status)
            .profileComplete(profileComplete)
            .readyForDietPlanGeneration(readyForPlan)
            .missingCriticalFields(missingCritical)
            .assessedAt(saved.getCreatedAt())
            .patientHealthSummary(summary)
            .confirmedMedicalConditions(confirmedConditions)
            .relevantLaboratoryFindings(relevantLabFindings)
            .potentialNutritionalConcerns(nutritionalConcerns)
            .knownAllergies(knownAllergies)
            .dietaryRestrictions(dietaryRestrictions)
            .recommendedFoodCategories(recommendedCategories)
            .foodCategoriesRequiringCaution(cautionCategories)
            .nutritionalRequirements(requirements)
            .missingClinicalInformation(missingInfo)
            .itemsRequiringClinicianReview(clinicianReviewItems)
            .conflictAlerts(conflictAlerts)
            .unconfirmedReportsWarning(unconfirmedWarning)
            .confirmedReportCount(confirmedReportCount)
            .unconfirmedReportCount(unconfirmedReportCount)
            .longitudinalLabTrends(longitudinal != null && longitudinal.getComparisons() != null ? longitudinal.getComparisons() : List.of())
            .personalAndMedicalSource(source1)
            .lifestyleAndDietarySource(source3)
            .build();
    }

    @Transactional
    public UnifiedHealthAssessmentResponse getOrGenerateAssessment(Long patientUserId, Long viewerUserId) {
        return generateAndSaveAssessment(patientUserId, viewerUserId);
    }

    @Transactional(readOnly = true)
    public List<PatientHealthAssessment> getHistory(Long patientUserId) {
        return assessmentRepo.findByPatientUserIdOrderByCreatedAtDesc(patientUserId);
    }

    private List<String> collectConditions(PatientProfile profile, Long patientUserId) {
        Set<String> conds = new LinkedHashSet<>();
        if (profile.getDiagnosedConditions() != null && !profile.getDiagnosedConditions().isBlank()) {
            Arrays.stream(profile.getDiagnosedConditions().split("[,;\n]+"))
                .map(String::trim).filter(s -> !s.isBlank()).forEach(conds::add);
        }
        if (profile.getDiabetesType() != null && !profile.getDiabetesType().isBlank()) {
            conds.add("Diabetes Type: " + profile.getDiabetesType());
        }
        if (profile.getBloodPressure() != null && !profile.getBloodPressure().isBlank()) {
            conds.add("Recorded Blood Pressure: " + profile.getBloodPressure());
        }
        if (conditionRepo != null) {
            conditionRepo.findByPatientUserIdAndActiveTrue(patientUserId).forEach(pc -> {
                if (pc.getConditionName() != null && !pc.getConditionName().isBlank()) {
                    conds.add(pc.getConditionName().trim() + (pc.getSeverity() != null ? " (" + pc.getSeverity() + ")" : ""));
                }
            });
        }
        return new ArrayList<>(conds);
    }

    private boolean hasLabAbnormal(List<LabFindingDto> findings, String... keywords) {
        for (LabFindingDto f : findings) {
            if (f.getParameterName() == null || "NORMAL".equalsIgnoreCase(f.getSeverity())) continue;
            String lower = f.getParameterName().toLowerCase(Locale.ROOT);
            for (String kw : keywords) {
                if (lower.contains(kw)) return true;
            }
        }
        return false;
    }

    private String buildSummary(User user, PatientProfileResponse prof, List<String> conds,
            List<LabFindingDto> findings, int totalReports, List<String> missingCritical) {
        StringBuilder sb = new StringBuilder();
        sb.append(user.getFullName());
        if (prof.getAge() != null) sb.append(", ").append(prof.getAge()).append(" yrs");
        if (prof.getGender() != null) sb.append(" (").append(prof.getGender()).append(")");
        if (prof.getBmi() != null) sb.append(" | BMI ").append(prof.getBmi()).append(" kg/m²");
        sb.append(". ");
        if (!conds.isEmpty()) {
            sb.append("Recorded conditions: ").append(String.join(", ", conds)).append(". ");
        } else {
            sb.append("No chronic clinical conditions recorded. ");
        }
        long abnormalLabs = findings.stream().filter(f -> !"NORMAL".equalsIgnoreCase(f.getSeverity())).count();
        if (totalReports == 0) {
            sb.append("No blood reports uploaded yet. ");
        } else if (findings.isEmpty()) {
            sb.append("Uploaded report(s) contain no confirmed biomarker measurements yet. ");
        } else {
            sb.append(findings.size()).append(" confirmed biomarker(s) evaluated (").append(abnormalLabs).append(" outside reference range). ");
        }
        if (!missingCritical.isEmpty()) {
            sb.append("Action needed before AI diet plan generation: complete ")
              .append(String.join(", ", missingCritical)).append(".");
        }
        return sb.toString().trim();
    }

    private String toJson(Object o) {
        try {
            return mapper.writeValueAsString(o);
        } catch (Exception e) {
            return "{}";
        }
    }
}
