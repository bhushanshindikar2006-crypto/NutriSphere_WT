package com.nutrisphere.nutrition.dietplan;

import com.nutrisphere.common.enums.ActivityLevel;
import com.nutrisphere.common.enums.Gender;
import com.nutrisphere.exception.*;
import com.nutrisphere.medical.condition.PatientConditionRepository;
import com.nutrisphere.medical.laboratory.LaboratoryReportRepository;
import com.nutrisphere.medical.laboratory.LaboratoryValueRepository;
import com.nutrisphere.notification.*;
import com.nutrisphere.nutrition.dietplan.dto.*;
import com.nutrisphere.patient.PatientProfile;
import com.nutrisphere.patient.PatientRepository;
import com.nutrisphere.user.UserRepository;
import com.nutrisphere.user.Role;
import com.nutrisphere.user.User;
import com.nutrisphere.nutrition.safety.AllergenSafetyService;
import com.nutrisphere.integrations.ai.AIMealGenerationService;
import com.nutrisphere.integrations.ai.AIProviderConfig;
import com.nutrisphere.integrations.ai.AIProviderException;
import com.nutrisphere.nutrition.food.FoodCompositionService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Slf4j
public class DietPlanService {

    private static final Map<String, Integer> MEAL_TYPE_ORDER = Map.of(
        "EARLY_MORNING", 1,
        "BREAKFAST", 2,
        "MID_MORNING", 3,
        "LUNCH", 4,
        "EVENING_SNACK", 5,
        "DINNER", 6,
        "BEDTIME", 7
    );

    private final DietPlanRepository planRepo;
    private final DietPlanMealRepository mealRepo;
    private final MealItemRepository itemRepo;
    private final UserRepository userRepo;
    private final PatientRepository patientRepo;
    private final PatientConditionRepository conditionRepo;
    private final LaboratoryReportRepository labReportRepo;
    private final LaboratoryValueRepository labValueRepo;
    private final NotificationService notifService;
    private final DietPlanStatusHistoryRepository statusHistoryRepo;
    private final AllergenSafetyService allergenSafetyService;
    private final AIMealGenerationService aiMealService;
    private final FoodCompositionService foodCompositionService;
    private final AIProviderConfig aiConfig;
    private final RuleBasedMealPlanGenerator ruleBasedGenerator;
    private final PlanPostGenerationValidator postValidator;
    private final PlanValidationProperties validationProps;
    private final com.fasterxml.jackson.databind.ObjectMapper objectMapper = new com.fasterxml.jackson.databind.ObjectMapper();

    @org.springframework.beans.factory.annotation.Autowired
    public DietPlanService(
            DietPlanRepository planRepo,
            DietPlanMealRepository mealRepo,
            MealItemRepository itemRepo,
            UserRepository userRepo,
            PatientRepository patientRepo,
            PatientConditionRepository conditionRepo,
            LaboratoryReportRepository labReportRepo,
            LaboratoryValueRepository labValueRepo,
            NotificationService notifService,
            DietPlanStatusHistoryRepository statusHistoryRepo,
            AllergenSafetyService allergenSafetyService,
            AIMealGenerationService aiMealService,
            FoodCompositionService foodCompositionService,
            AIProviderConfig aiConfig,
            RuleBasedMealPlanGenerator ruleBasedGenerator,
            PlanPostGenerationValidator postValidator,
            PlanValidationProperties validationProps) {
        this.planRepo = planRepo;
        this.mealRepo = mealRepo;
        this.itemRepo = itemRepo;
        this.userRepo = userRepo;
        this.patientRepo = patientRepo;
        this.conditionRepo = conditionRepo;
        this.labReportRepo = labReportRepo;
        this.labValueRepo = labValueRepo;
        this.notifService = notifService;
        this.statusHistoryRepo = statusHistoryRepo;
        this.allergenSafetyService = allergenSafetyService;
        this.aiMealService = aiMealService;
        this.foodCompositionService = foodCompositionService;
        this.aiConfig = aiConfig != null ? aiConfig : new AIProviderConfig();
        this.validationProps = validationProps != null ? validationProps : new PlanValidationProperties();
        this.ruleBasedGenerator = ruleBasedGenerator != null
            ? ruleBasedGenerator
            : new RuleBasedMealPlanGenerator(allergenSafetyService, foodCompositionService);
        this.postValidator = postValidator != null
            ? postValidator
            : new PlanPostGenerationValidator(allergenSafetyService, this.ruleBasedGenerator, this.validationProps);
    }

    public DietPlanService(
            DietPlanRepository planRepo,
            DietPlanMealRepository mealRepo,
            MealItemRepository itemRepo,
            UserRepository userRepo,
            PatientRepository patientRepo,
            PatientConditionRepository conditionRepo,
            LaboratoryReportRepository labReportRepo,
            LaboratoryValueRepository labValueRepo,
            NotificationService notifService,
            DietPlanStatusHistoryRepository statusHistoryRepo,
            AllergenSafetyService allergenSafetyService) {
        this(planRepo, mealRepo, itemRepo, userRepo, patientRepo, conditionRepo,
             labReportRepo, labValueRepo, notifService, statusHistoryRepo, allergenSafetyService,
             null, null, new AIProviderConfig(), null, null, new PlanValidationProperties());
    }

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.assignment.DietitianPatientRepository dietitianPatientRepo;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.assignment.DoctorPatientRepository doctorPatientRepo;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private DailyMealReviewRepository dailyReviewRepo;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private DailyMealReviewHistoryRepository dailyReviewHistoryRepo;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.nutrition.requirements.RequirementRepository requirementRepo;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private DietPlanReviewRepository dietPlanReviewRepo;

    /** First non-null of: explicit request value, patient's active requirement record, patient profile target. */
    private static Double pick(Double requested, Double fromRequirement, Double fromProfile) {
        if (requested != null) return requested;
        if (fromRequirement != null) return fromRequirement;
        return fromProfile;
    }

    public void setDietitianPatientRepo(com.nutrisphere.assignment.DietitianPatientRepository repo) {
        this.dietitianPatientRepo = repo;
    }

    public void setDoctorPatientRepo(com.nutrisphere.assignment.DoctorPatientRepository repo) {
        this.doctorPatientRepo = repo;
    }

    public void setDietPlanReviewRepo(DietPlanReviewRepository repo) {
        this.dietPlanReviewRepo = repo;
    }

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.nutrition.requirements.RequirementCalculator requirementCalculator;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.nutrition.logging.FoodLogRepository foodLogRepo;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private MealStatusHistoryRepository mealStatusHistoryRepo;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.privacy.PrivacyConsentService privacyConsentService;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.clinical.assessment.UnifiedHealthAssessmentService unifiedAssessmentService;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private org.springframework.transaction.PlatformTransactionManager transactionManager;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private DietPlanAsyncRunner asyncRunner;

    private <T> T inTx(java.util.function.Supplier<T> work) {
        if (transactionManager == null) {
            return work.get();
        }
        return new org.springframework.transaction.support.TransactionTemplate(transactionManager)
            .execute(status -> work.get());
    }

    private void inTxVoid(Runnable work) {
        inTx(() -> { work.run(); return null; });
    }

    // =========================================================================
    // 1. VALIDATED 30-DAY AI & RULE-BASED MEAL PLAN GENERATION
    // =========================================================================

    public DietPlanResponse generateAiPlan(Long patientUserId, Long requesterUserId) {
        return generateAiPlanStrict(patientUserId, requesterUserId, 30, LocalDate.now());
    }

    public DietPlanResponse generateAiPlan(Long patientUserId, Long requesterUserId, int durationDays) {
        return generateAiPlanStrict(patientUserId, requesterUserId, durationDays, LocalDate.now());
    }

    public DietPlanResponse generateAiPlan(Long patientUserId, Long requesterUserId, int durationDays, LocalDate startDate) {
        return generateAiPlanStrict(patientUserId, requesterUserId, durationDays, startDate);
    }

    public DietPlanResponse generateAiPlanStrict(Long patientUserId, Long requesterUserId, int durationDays, LocalDate startDate) {
        PreparedPlanContext ctx = prepareAndValidateContext(patientUserId, requesterUserId, durationDays, startDate, true);
        if (aiMealService == null || aiConfig == null || !aiConfig.isConfiguredAndEnabled()) {
            String reason = (aiConfig != null && aiConfig.getUnavailableReason() != null)
                ? aiConfig.getUnavailableReason()
                : "AI provider is not configured";
            throw new AIProviderException("AI 30-day diet plan generation requires a configured AI provider ("
                + reason + "). Configure OPENAI_API_KEY in the backend environment or explicitly choose Rule-Based Clinical Catalog generation.");
        }
        if (privacyConsentService != null) {
            privacyConsentService.assertAiProcessingAllowed(patientUserId);
        }

        DietPlan plan = inTx(() -> createPlanShell(ctx, GenerationSource.AI, "AI", "IN_PROGRESS"));
        executeBatchedStrictAi(plan.getId(), ctx.targetDates(), ctx);
        DietPlan updated = planRepo.findById(plan.getId()).orElse(plan);
        if (updated.getDaysGenerated() != null && updated.getDaysGenerated() == 0
                && "FAILED".equals(updated.getBatchStatus())) {
            throw new AIProviderException(updated.getLastGenerationError() != null
                ? updated.getLastGenerationError()
                : "AI meal plan generation failed before producing any valid day.");
        }
        return inTx(() -> toResponse(planRepo.findById(plan.getId()).orElse(updated)));
    }

    public DietPlanResponse startAsyncAiPlanGeneration(Long patientUserId, Long requesterUserId, int durationDays, LocalDate startDate) {
        PreparedPlanContext ctx = prepareAndValidateContext(patientUserId, requesterUserId, durationDays, startDate, true);
        if (aiMealService == null || aiConfig == null || !aiConfig.isConfiguredAndEnabled()) {
            String reason = (aiConfig != null && aiConfig.getUnavailableReason() != null)
                ? aiConfig.getUnavailableReason()
                : "AI provider is not configured";
            throw new AIProviderException("AI 30-day diet plan generation requires a configured AI provider ("
                + reason + "). Configure OPENAI_API_KEY in the backend environment or explicitly choose Rule-Based Clinical Catalog generation.");
        }
        if (privacyConsentService != null) {
            privacyConsentService.assertAiProcessingAllowed(patientUserId);
        }

        DietPlan plan = inTx(() -> createPlanShell(ctx, GenerationSource.AI, "AI", "PENDING"));
        final Long planId = plan.getId();
        Runnable bgTask = () -> {
            try {
                inTxVoid(() -> planRepo.findById(planId).ifPresent(p -> {
                    p.setBatchStatus("IN_PROGRESS");
                    planRepo.save(p);
                }));
                executeBatchedStrictAi(planId, ctx.targetDates(), ctx);
            } catch (Exception ex) {
                log.error("Async AI generation failed unexpectedly for plan {}: {}", planId, ex.getMessage(), ex);
                inTxVoid(() -> planRepo.findById(planId).ifPresent(p -> {
                    if ("PENDING".equals(p.getBatchStatus()) || "IN_PROGRESS".equals(p.getBatchStatus())) {
                        p.setBatchStatus(p.getDaysGenerated() != null && p.getDaysGenerated() > 0 ? "PARTIALLY_GENERATED" : "FAILED");
                        p.setLastGenerationError(truncateStr(ex.getMessage(), 1000));
                        planRepo.save(p);
                    }
                }));
            }
        };
        if (asyncRunner != null) {
            asyncRunner.runAsync(bgTask);
        } else {
            bgTask.run();
        }
        return inTx(() -> toResponse(plan));
    }

    public DietPlanResponse resumePlanGeneration(Long planId, Long requesterUserId) {
        DietPlan plan = planRepo.findById(planId)
            .orElseThrow(() -> new ResourceNotFoundException("Diet plan not found with ID: " + planId));
        if (plan.getStatus() == DietPlanStatus.APPROVED) {
            throw new BadRequestException("Cannot resume or alter an already APPROVED diet plan. Create a new version instead.");
        }
        if (requesterUserId != null && !requesterUserId.equals(plan.getPatientUserId())
                && !requesterUserId.equals(plan.getDietitianUserId())
                && !requesterUserId.equals(plan.getDoctorUserId())) {
            User requester = userRepo.findById(requesterUserId).orElse(null);
            boolean privileged = requester != null && (requester.getRole() == Role.ADMIN || requester.getRole() == Role.DOCTOR || requester.getRole() == Role.DIETITIAN);
            if (!privileged) {
                throw new ForbiddenException("Not authorized to resume generation for this diet plan.");
            }
        }
        if (aiMealService == null || aiConfig == null || !aiConfig.isConfiguredAndEnabled()) {
            throw new AIProviderException("AI plan generation cannot resume without a configured OPENAI_API_KEY.");
        }
        if (privacyConsentService != null) {
            privacyConsentService.assertAiProcessingAllowed(plan.getPatientUserId());
        }

        LocalDate pStart = plan.getStartDate() != null ? plan.getStartDate() : LocalDate.now();
        int total = plan.getTotalDays() != null && plan.getTotalDays() > 0 ? plan.getTotalDays() : 30;
        LocalDate pEnd = plan.getEndDate() != null ? plan.getEndDate() : pStart.plusDays(total - 1);

        Set<LocalDate> existingDates = mealRepo.findByDietPlanIdOrderByPlanDateAscSortOrderAsc(plan.getId()).stream()
            .map(DietPlanMeal::getPlanDate)
            .filter(Objects::nonNull)
            .collect(Collectors.toSet());

        List<LocalDate> missingDates = new ArrayList<>();
        LocalDate cur = pStart;
        while (!cur.isAfter(pEnd)) {
            if (!existingDates.contains(cur)) {
                missingDates.add(cur);
            }
            cur = cur.plusDays(1);
        }

        if (missingDates.isEmpty()) {
            inTxVoid(() -> planRepo.findById(planId).ifPresent(p -> {
                p.setDaysGenerated(existingDates.size());
                p.setBatchStatus("COMPLETED");
                p.setFailedDates(null);
                p.setLastGenerationError(null);
                planRepo.save(p);
            }));
            return getPlanById(planId);
        }

        PreparedPlanContext ctx = prepareAndValidateContext(plan.getPatientUserId(), requesterUserId, total, pStart, false);
        // Seed non-repetition history from already saved meals in this plan
        List<String> existingMealNames = mealRepo.findByDietPlanIdOrderByPlanDateAscSortOrderAsc(planId).stream()
            .map(DietPlanMeal::getMealName)
            .filter(Objects::nonNull)
            .distinct()
            .collect(Collectors.toCollection(ArrayList::new));
        ctx.aiContext().setRecentMealNamesHistory(existingMealNames);

        inTxVoid(() -> planRepo.findById(planId).ifPresent(p -> {
            p.setBatchStatus("IN_PROGRESS");
            planRepo.save(p);
        }));

        executeBatchedStrictAi(planId, missingDates, ctx);
        return getPlanById(planId);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getGenerationStatus(Long planId) {
        DietPlan p = planRepo.findById(planId)
            .orElseThrow(() -> new ResourceNotFoundException("Diet plan not found with ID: " + planId));
        Map<String, Object> status = new LinkedHashMap<>();
        status.put("planId", p.getId());
        status.put("batchStatus", p.getBatchStatus());
        status.put("daysGenerated", p.getDaysGenerated() != null ? p.getDaysGenerated() : 0);
        status.put("totalDays", p.getTotalDays() != null ? p.getTotalDays() : 30);
        status.put("currentBatch", p.getCurrentBatch() != null ? p.getCurrentBatch() : 0);
        status.put("generationSource", p.getGenerationSource() != null ? p.getGenerationSource().name() : "RULE_BASED");
        status.put("generationMode", p.getGenerationMode());
        status.put("failedDates", p.getFailedDates());
        status.put("lastGenerationError", p.getLastGenerationError());
        status.put("planStatus", p.getStatus() != null ? p.getStatus().name() : null);
        return status;
    }

    public DietPlanResponse generatePlan(Long patientUserId, Long requesterUserId, int durationDays, LocalDate startDate, boolean preferAi) {
        PreparedPlanContext ctx = prepareAndValidateContext(patientUserId, requesterUserId, durationDays, startDate, false);
        int actualDuration = ctx.actualDuration();
        AIMealGenerationService.PatientMealContext aiContext = ctx.aiContext();
        AllergenSafetyService.AllergyParseResult allergyParse = ctx.allergyParse();
        List<LocalDate> targetDates = ctx.targetDates();

        // Legacy fallback-capable path used explicitly by rule-based generator & reliability unit tests
        boolean aiActive = preferAi && aiMealService != null && aiConfig != null && aiConfig.isConfiguredAndEnabled();
        String fallbackReason = null;
        if (aiActive && privacyConsentService != null) {
            try {
                privacyConsentService.assertAiProcessingAllowed(patientUserId);
            } catch (ForbiddenException consentEx) {
                aiActive = false;
                fallbackReason = "AI processing opted out under patient DPDP privacy consent; used rule-based catalog";
                log.info("Patient {} disabled AI processing consent; falling back to rule-based catalog.", patientUserId);
            }
        }
        if (!preferAi) {
            fallbackReason = "Rule-based catalog generator selected";
        } else if (!aiActive && fallbackReason == null) {
            fallbackReason = (aiConfig != null && aiConfig.getUnavailableReason() != null)
                ? aiConfig.getUnavailableReason()
                : "AI service not available; used rule-based catalog";
            log.info("AI generation unavailable for patient {} ({}). Falling back to rule-based catalog.", patientUserId, fallbackReason);
        }

        AIMealGenerationService.GeneratedPlanPayload rawPayload;
        if (aiActive) {
            try {
                rawPayload = aiMealService.generateMealPlan(aiContext);
            } catch (Exception e) {
                log.warn("AI meal generation failed for patient {}, falling back to rule-based catalog: {}", patientUserId, e.getMessage());
                aiActive = false;
                fallbackReason = "AI generation failed (" + e.getMessage() + "); fell back to rule-based catalog";
                rawPayload = ruleBasedGenerator.generatePlan(aiContext, validationProps.getNoRepeatWindowDays());
            }
        } else {
            rawPayload = ruleBasedGenerator.generatePlan(aiContext, validationProps.getNoRepeatWindowDays());
        }

        ValidatedPlanResult validated = validateAndRepairPlan(rawPayload, aiContext, targetDates, aiActive, fallbackReason, allergyParse);
        GenerationSource finalSource = validated.finalSource();

        return inTx(() -> {
            DietPlan plan = createPlanShell(ctx, finalSource, preferAi ? finalSource.name() : "RULE_BASED", "COMPLETED");
            String validationReportJson = null;
            try {
                validationReportJson = objectMapper.writeValueAsString(validated.report());
            } catch (Exception e) {
                log.warn("Failed to serialize validation report: {}", e.getMessage());
            }
            plan.setValidationReport(validationReportJson);
            plan.setNotes(validated.payload().getClinicalRationale());
            plan = planRepo.save(plan);

            saveValidatedMeals(plan, validated.payload(), targetDates, validated.daySources());
            int savedDays = (int) mealRepo.findByDietPlanIdOrderByPlanDateAscSortOrderAsc(plan.getId()).stream()
                .map(DietPlanMeal::getPlanDate).filter(Objects::nonNull).distinct().count();
            plan.setDaysGenerated(savedDays > 0 ? savedDays : actualDuration);
            planRepo.save(plan);

            recordInitialAuditAndNotify(plan, requesterUserId, validated.report().getOverallStatus(), actualDuration);
            return toResponse(plan);
        });
    }

    private record PreparedPlanContext(
        Long patientUserId,
        Long requesterUserId,
        int actualDuration,
        LocalDate planStart,
        LocalDate planEnd,
        List<LocalDate> targetDates,
        AIMealGenerationService.PatientMealContext aiContext,
        AllergenSafetyService.AllergyParseResult allergyParse,
        Long assignedDietitianId,
        Long assignedDoctorId,
        Long assessmentId,
        String clinicalRationale
    ) {}

    private PreparedPlanContext prepareAndValidateContext(Long patientUserId, Long requesterUserId, int durationDays, LocalDate startDate, boolean triggerAssessment) {
        int actualDuration = (durationDays > 0 && durationDays <= 90) ? durationDays : 30;
        LocalDate planStart = (startDate != null) ? startDate : LocalDate.now();
        LocalDate planEnd = planStart.plusDays(actualDuration - 1);

        PatientProfile profile = patientRepo.findByUserId(patientUserId).orElse(null);
        List<String> missingFields = collectMissingCriticalFields(profile);
        if (!missingFields.isEmpty()) {
            throw new BadRequestException("Cannot generate personalized diet plan because critical patient profile fields are missing: "
                + String.join(", ", missingFields) + ". Please complete these details in My Profile first.");
        }

        double weight = profile.getWeightKg();
        double height = profile.getHeightCm();
        int age = Math.max(1, java.time.Period.between(profile.getDateOfBirth(), LocalDate.now()).getYears());
        Gender gender = profile.getGender();
        ActivityLevel activity = profile.getActivityLevel();
        String healthGoal = (profile.getHealthGoals() != null && !profile.getHealthGoals().isBlank())
            ? profile.getHealthGoals() : "MAINTENANCE";
        double bmi = weight / Math.pow(height / 100.0, 2);

        Long assessmentId = null;
        if (triggerAssessment && unifiedAssessmentService != null) {
            try {
                var assessment = unifiedAssessmentService.generateAndSaveAssessment(patientUserId, requesterUserId);
                assessmentId = assessment.getAssessmentId();
            } catch (Exception ex) {
                log.warn("Unified assessment snapshot save skipped before plan generation: {}", ex.getMessage());
            }
        }

        List<String> detectedDeficiencies = new ArrayList<>();
        var reports = labReportRepo.findByPatientUserIdOrderByReportDateDesc(patientUserId);
        if (reports != null) {
            for (var rep : reports) {
                var values = labValueRepo.findByReportId(rep.getId());
                if (values == null) continue;
                for (var v : values) {
                    if (!v.isConfirmed() || v.getParameterName() == null) continue;
                    String pName = v.getParameterName().toLowerCase();
                    Double num = parseDoubleSafe(v.getValue());
                    if (num != null) {
                        if ((pName.contains("vitamin d") || pName.contains("25-oh") || pName.contains("d3")) && num < 30.0) {
                            detectedDeficiencies.add("Vitamin D3 Insufficiency (" + num + " ng/mL)");
                        } else if ((pName.contains("b12") || pName.contains("cobalamin")) && num < 250.0) {
                            detectedDeficiencies.add("Vitamin B12 Deficiency (" + num + " pg/mL)");
                        } else if ((pName.contains("ferritin") || pName.contains("iron") || pName.contains("hemoglobin") || pName.contains("haemoglobin")) && num < (pName.contains("hemoglobin") ? 12.0 : 30.0)) {
                            detectedDeficiencies.add("Iron / Ferritin Deficiency (" + num + ")");
                        } else if ((pName.contains("glucose") || pName.contains("sugar") || pName.contains("hba1c")) && (pName.contains("hba1c") ? num >= 5.7 : num > 100.0)) {
                            detectedDeficiencies.add("Elevated Glycemic Marker (" + v.getParameterName() + ": " + num + ")");
                        } else if ((pName.contains("cholesterol") || pName.contains("ldl")) && num > 100.0) {
                            detectedDeficiencies.add("Elevated LDL / Lipids (" + num + " mg/dL)");
                        } else if ((pName.contains("creatinine") || pName.contains("egfr") || pName.contains("urea")) && ((pName.contains("egfr") && num < 60.0) || (pName.contains("creatinine") && num > 1.3))) {
                            detectedDeficiencies.add("Renal Function Marker Outside Range (" + v.getParameterName() + ": " + num + ")");
                        }
                    }
                }
            }
        }

        List<String> conditionsList = new ArrayList<>();
        if (profile.getDiagnosedConditions() != null && !profile.getDiagnosedConditions().isBlank()) {
            conditionsList.add(profile.getDiagnosedConditions());
        }
        if (profile.getDiabetesType() != null && !profile.getDiabetesType().isBlank()) {
            conditionsList.add("Diabetes Type: " + profile.getDiabetesType());
        }
        if (profile.getBloodPressure() != null && !profile.getBloodPressure().isBlank()) {
            conditionsList.add("Blood Pressure: " + profile.getBloodPressure());
        }
        if (conditionRepo != null) {
            try {
                var storedConds = conditionRepo.findByPatientUserIdAndActiveTrue(patientUserId);
                if (storedConds != null) {
                    storedConds.forEach(c -> {
                        if (c.getConditionName() != null && !c.getConditionName().isBlank()) {
                            conditionsList.add(c.getConditionName());
                        }
                    });
                }
            } catch (Exception ignored) {}
        }

        var calcReq = com.nutrisphere.nutrition.requirements.dto.RequirementCalculationRequest.builder()
            .patientUserId(patientUserId)
            .weightKg(weight)
            .heightCm(height)
            .ageYears(age)
            .gender(gender)
            .activityLevel(activity)
            .goal(healthGoal)
            .formula("MIFFLIN_ST_JEOR")
            .conditions(conditionsList)
            .deficiencies(detectedDeficiencies)
            .build();
        var calc = (requirementCalculator != null) ? requirementCalculator : new com.nutrisphere.nutrition.requirements.RequirementCalculator();
        var reqResp = calc.calculate(calcReq);
        // Apply clinician requirement overrides if saved
        if (requirementRepo != null) {
            requirementRepo.findFirstByPatientUserIdAndActiveTrue(patientUserId).ifPresent(saved -> {
                if (saved.getCaloriesTarget() != null) reqResp.setCaloriesTarget(saved.getCaloriesTarget());
                if (saved.getProteinGTarget() != null) reqResp.setProteinGTarget(saved.getProteinGTarget());
                if (saved.getCarbsGTarget() != null) reqResp.setCarbsGTarget(saved.getCarbsGTarget());
                if (saved.getFatGTarget() != null) reqResp.setFatGTarget(saved.getFatGTarget());
                if (saved.getFiberGTarget() != null) reqResp.setFiberGTarget(saved.getFiberGTarget());
                if (saved.getWaterMlTarget() != null) reqResp.setWaterMlTarget(saved.getWaterMlTarget());
            });
        }

        Long assignedDietitianId = dietitianPatientRepo != null
            ? dietitianPatientRepo.findByPatientUserIdAndActiveTrue(patientUserId).stream()
                .map(com.nutrisphere.assignment.DietitianPatient::getDietitianUserId).findFirst().orElse(null)
            : null;
        Long assignedDoctorId = doctorPatientRepo != null
            ? doctorPatientRepo.findByPatientUserIdAndActiveTrue(patientUserId).stream()
                .map(com.nutrisphere.assignment.DoctorPatient::getDoctorUserId).findFirst().orElse(null)
            : null;

        AllergenSafetyService.AllergyParseResult allergyParse = allergenSafetyService.parsePatientAllergies(profile.getAllergies());
        List<String> allergyTokens = new ArrayList<>(allergyParse.getAllergenIds());

        List<String> recentMeals = new ArrayList<>();
        try {
            planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.APPROVED)
                .ifPresent(p -> mealRepo.findByDietPlanIdOrderBySortOrder(p.getId()).stream()
                    .map(DietPlanMeal::getMealName).filter(Objects::nonNull).distinct().limit(25).forEach(recentMeals::add));
        } catch (Exception ignored) {}

        List<LocalDate> targetDates = new ArrayList<>();
        for (int i = 0; i < actualDuration; i++) {
            targetDates.add(planStart.plusDays(i));
        }

        String constraintsSummary = profile.getDietaryRestrictions() != null ? profile.getDietaryRestrictions() : "";
        AIMealGenerationService.PatientMealContext aiContext = AIMealGenerationService.PatientMealContext.builder()
            .patientId(patientUserId)
            .age(age)
            .gender(gender.name())
            .weightKg(weight)
            .heightCm(height)
            .bmi(bmi)
            .dietaryPreference(profile.getDietaryPreference())
            .allergies(allergyTokens)
            .foodIntolerancesDislikes(profile.getFoodIntolerances())
            .healthConditions(conditionsList)
            .diabetesType(profile.getDiabetesType())
            .labDeficiencies(detectedDeficiencies)
            .currentMedications(profile.getCurrentMedications())
            .pastSurgeries(profile.getPreviousSurgeries())
            .familyMedicalHistory(profile.getFamilyMedicalHistory())
            .regionalFoodPreferences(profile.getRegionalFoodPreferences())
            .foodsLiked(profile.getFoodsLiked())
            .foodsDisliked(profile.getFoodsDisliked())
            .mealTimings(profile.getMealTimings())
            .mealsPerDay(profile.getMealsPerDay())
            .sleepRoutine(profile.getSleepRoutine())
            .workSchedule(profile.getWorkSchedule())
            .cookingPreferences(profile.getCookingPreferences())
            .typicalFoodIntake(profile.getTypicalFoodIntake())
            .clinicalConstraintsSummary(constraintsSummary)
            .activityLevel(activity.name())
            .healthGoal(healthGoal)
            .targetCalories(reqResp.getCaloriesTarget())
            .targetProteinG(reqResp.getProteinGTarget())
            .targetCarbsG(reqResp.getCarbsGTarget())
            .targetFatG(reqResp.getFatGTarget())
            .targetFiberG(reqResp.getFiberGTarget())
            .targetDates(targetDates)
            .recentMealNamesHistory(recentMeals)
            .build();

        return new PreparedPlanContext(patientUserId, requesterUserId, actualDuration, planStart, planEnd,
            targetDates, aiContext, allergyParse, assignedDietitianId, assignedDoctorId, assessmentId, reqResp.getClinicalRationale());
    }

    private List<String> collectMissingCriticalFields(PatientProfile profile) {
        List<String> missing = new ArrayList<>();
        if (profile == null) {
            missing.add("Complete Patient Profile");
            return missing;
        }
        if (profile.getDateOfBirth() == null) missing.add("Date of Birth");
        if (profile.getGender() == null) missing.add("Gender");
        if (profile.getHeightCm() == null || profile.getHeightCm() <= 50.0) missing.add("Height (cm)");
        if (profile.getWeightKg() == null || profile.getWeightKg() <= 15.0) missing.add("Weight (kg)");
        if (profile.getActivityLevel() == null) missing.add("Physical Activity Level");
        if (profile.getDietaryPreference() == null || profile.getDietaryPreference().isBlank()) missing.add("Dietary Preference");
        return missing;
    }

    private DietPlan createPlanShell(PreparedPlanContext ctx, GenerationSource source, String mode, String batchStatus) {
        List<DietPlanStatus> priorUnapproved = List.of(
            DietPlanStatus.PENDING_REVIEW, DietPlanStatus.SUBMITTED,
            DietPlanStatus.UNDER_REVIEW, DietPlanStatus.CHANGES_REQUESTED
        );
        planRepo.findByPatientUserIdAndStatusIn(ctx.patientUserId(), priorUnapproved).forEach(oldPlan -> {
            oldPlan.setStatus(DietPlanStatus.ARCHIVED);
            planRepo.save(oldPlan);
        });

        String modelName = source == GenerationSource.AI
            ? (aiConfig.getModel() != null ? aiConfig.getModel() : "gpt-4o-mini")
            : "icmr-nin-catalog-v1";
        String providerName = source == GenerationSource.AI
            ? (aiConfig.getProvider() != null ? aiConfig.getProvider() : "openai")
            : "rule-based-catalog";
        String sourceLabel = source == GenerationSource.AI ? "AI-Generated" : "Rule-Based";
        String descEngine = source == GenerationSource.AI
            ? providerName + " (" + modelName + ")"
            : "ICMR-NIN Rule-Based Catalog Engine (" + modelName + ")";

        return planRepo.save(DietPlan.builder()
            .patientUserId(ctx.patientUserId())
            .dietitianUserId(ctx.assignedDietitianId())
            .doctorUserId(ctx.assignedDoctorId())
            .title(sourceLabel + " " + ctx.actualDuration() + "-Day Diet Calendar (" + ctx.aiContext().getHealthGoal() + ")")
            .description("Personalized " + ctx.actualDuration() + "-day clinical Indian nutrition protocol generated via " + descEngine + ". " + ctx.clinicalRationale())
            .startDate(ctx.planStart())
            .endDate(ctx.planEnd())
            .targetCalories(ctx.aiContext().getTargetCalories())
            .targetProteinG(ctx.aiContext().getTargetProteinG())
            .targetCarbsG(ctx.aiContext().getTargetCarbsG())
            .targetFatG(ctx.aiContext().getTargetFatG())
            .targetFiberG(ctx.aiContext().getTargetFiberG())
            .targetWaterMl(Math.max(2000.0, Math.round(ctx.aiContext().getWeightKg() * 35.0)))
            .generationModel(modelName)
            .generationProvider(providerName)
            .generationSource(source)
            .generationMode(mode)
            .assessmentId(ctx.assessmentId())
            .version(1)
            .totalDays(ctx.actualDuration())
            .daysGenerated(0)
            .currentBatch(0)
            .batchStatus(batchStatus)
            .status(DietPlanStatus.PENDING_REVIEW)
            .doctorReviewStatus(ctx.assignedDoctorId() != null ? "PENDING" : null)
            .dietitianReviewStatus(ctx.assignedDietitianId() != null ? "PENDING" : null)
            .build());
    }

    private void executeBatchedStrictAi(Long planId, List<LocalDate> datesToGenerate, PreparedPlanContext ctx) {
        int batchSize = 3;
        int windowSize = Math.max(1, validationProps.getNoRepeatWindowDays());
        int maxRetries = Math.max(1, validationProps.getMaxRegenerationAttempts());

        List<String> runningHistory = new ArrayList<>(
            ctx.aiContext().getRecentMealNamesHistory() != null ? ctx.aiContext().getRecentMealNamesHistory() : List.of()
        );
        Deque<Set<String>> recentWindow = new ArrayDeque<>();
        List<Map<String, String>> failedEntries = new ArrayList<>();
        List<PlanValidationReport.DayValidationResult> dayReports = new ArrayList<>();
        int passedDays = 0;
        int aiRegenDays = 0;
        int warningDays = 0;
        boolean sawProviderError = false;
        boolean sawValidationError = false;
        String lastErr = null;
        String clinicalRationale = ctx.clinicalRationale();

        int totalBatches = (int) Math.ceil(datesToGenerate.size() / (double) batchSize);
        for (int b = 0; b < totalBatches; b++) {
            final int batchNumber = b + 1;
            int from = b * batchSize;
            int to = Math.min(from + batchSize, datesToGenerate.size());
            List<LocalDate> batchDates = datesToGenerate.subList(from, to);

            inTxVoid(() -> planRepo.findById(planId).ifPresent(p -> {
                p.setCurrentBatch(batchNumber);
                planRepo.save(p);
            }));

            AIMealGenerationService.GeneratedPlanPayload batchPayload;
            try {
                var batchCtx = aiMealService.copyContextWithDates(ctx.aiContext(), batchDates, runningHistory);
                batchPayload = aiMealService.generateSingleBatch(batchCtx);
                if (batchPayload.getClinicalRationale() != null && !batchPayload.getClinicalRationale().isBlank()) {
                    clinicalRationale = batchPayload.getClinicalRationale();
                }
            } catch (Exception ex) {
                sawProviderError = true;
                lastErr = "Batch " + batchNumber + " (" + batchDates.get(0) + "): " + ex.getMessage();
                log.warn("Strict AI batch {} failed for plan {}: {}", batchNumber, planId, ex.getMessage());
                for (LocalDate fd : batchDates) {
                    failedEntries.add(Map.of("date", fd.toString(), "reason", truncateStr(ex.getMessage(), 220)));
                }
                continue;
            }

            Map<String, AIMealGenerationService.GeneratedDay> dayMap = indexPayloadDays(batchPayload);
            for (int j = 0; j < batchDates.size(); j++) {
                LocalDate date = batchDates.get(j);
                String dateKey = date.toString();
                Set<String> recentDishSet = flattenRecentSet(recentWindow);

                AIMealGenerationService.GeneratedDay candidate = dayMap.get(dateKey);
                if (candidate == null && batchPayload.getDays() != null && j < batchPayload.getDays().size()) {
                    candidate = batchPayload.getDays().get(j);
                }

                var outcome = postValidator.validateDay(candidate, ctx.aiContext(), recentDishSet, ctx.allergyParse());
                int retryCount = 0;
                List<String> violationsResolved = new ArrayList<>();
                String dayStatus = "PASSED";

                if (!outcome.isValid()) {
                    violationsResolved.addAll(outcome.getViolations());
                    for (int attempt = 1; attempt <= maxRetries; attempt++) {
                        retryCount = attempt;
                        try {
                            var retryCtx = aiMealService.copyContextWithDates(ctx.aiContext(), List.of(date), new ArrayList<>(recentDishSet));
                            retryCtx.setValidationFeedback(outcome.getViolations());
                            var retryPayload = aiMealService.generateSingleBatch(retryCtx);
                            var retriedDay = (retryPayload != null && retryPayload.getDays() != null && !retryPayload.getDays().isEmpty())
                                ? retryPayload.getDays().get(0) : null;
                            outcome = postValidator.validateDay(retriedDay, ctx.aiContext(), recentDishSet, ctx.allergyParse());
                            if (retriedDay != null) candidate = retriedDay;
                            if (outcome.isValid()) {
                                dayStatus = "PASSED_AFTER_RETRY";
                                aiRegenDays++;
                                break;
                            } else {
                                outcome.getViolations().forEach(v -> { if (!violationsResolved.contains(v)) violationsResolved.add(v); });
                            }
                        } catch (Exception retryEx) {
                            sawProviderError = true;
                            lastErr = retryEx.getMessage();
                            violationsResolved.add("AI_RETRY_ERROR: " + retryEx.getMessage());
                        }
                    }
                } else {
                    passedDays++;
                }

                if (!outcome.isValid()) {
                    sawValidationError = true;
                    String failReason = String.join("; ", outcome.getViolations());
                    lastErr = "Date " + dateKey + " validation failed: " + failReason;
                    failedEntries.add(Map.of("date", dateKey, "reason", truncateStr(failReason, 220)));
                    dayReports.add(PlanValidationReport.DayValidationResult.builder()
                        .date(dateKey).daySource("AI").status("VALIDATION_FAILED").regenerationAttempts(retryCount)
                        .actualCalories(outcome.getActualCalories()).targetCalories(ctx.aiContext().getTargetCalories())
                        .violationsResolved(violationsResolved).residualWarnings(outcome.getViolations()).build());
                    continue; // Strictly DO NOT save failed day or substitute hardcoded rule-based meals!
                }

                final AIMealGenerationService.GeneratedDay validDay = candidate;
                validDay.setDate(dateKey);
                if (!outcome.getWarnings().isEmpty() && "PASSED".equals(dayStatus)) {
                    dayStatus = "PASSED_WITH_WARNINGS";
                    warningDays++;
                }

                // Commit this single validated day cleanly in its own transaction
                inTxVoid(() -> {
                    DietPlan curPlan = planRepo.findById(planId).orElseThrow();
                    saveValidatedMeals(curPlan,
                        new AIMealGenerationService.GeneratedPlanPayload(null, List.of(validDay)),
                        List.of(date), Map.of(dateKey, "AI"));
                    int distinctSaved = (int) mealRepo.findByDietPlanIdOrderByPlanDateAscSortOrderAsc(planId).stream()
                        .map(DietPlanMeal::getPlanDate).filter(Objects::nonNull).distinct().count();
                    curPlan.setDaysGenerated(distinctSaved);
                    planRepo.save(curPlan);
                });

                if (validDay.getMeals() != null) {
                    validDay.getMeals().stream().map(AIMealGenerationService.GeneratedMeal::getMealName)
                        .filter(Objects::nonNull).forEach(runningHistory::add);
                }
                recentWindow.addLast(outcome.getMainDishNamesLower() != null ? outcome.getMainDishNamesLower() : Set.of());
                while (recentWindow.size() > windowSize) recentWindow.removeFirst();

                dayReports.add(PlanValidationReport.DayValidationResult.builder()
                    .date(dateKey).daySource("AI").status(dayStatus).regenerationAttempts(retryCount)
                    .actualCalories(outcome.getActualCalories()).targetCalories(ctx.aiContext().getTargetCalories())
                    .actualProteinG(outcome.getActualProteinG()).targetProteinG(ctx.aiContext().getTargetProteinG())
                    .actualCarbsG(outcome.getActualCarbsG()).targetCarbsG(ctx.aiContext().getTargetCarbsG())
                    .actualFatG(outcome.getActualFatG()).targetFatG(ctx.aiContext().getTargetFatG())
                    .actualFiberG(outcome.getActualFiberG()).actualSodiumMg(outcome.getActualSodiumMg())
                    .violationsResolved(violationsResolved).residualWarnings(outcome.getWarnings()).build());
            }
        }

        final String finalRationale = clinicalRationale;
        final String finalErr = lastErr;
        final boolean onlyValidationErr = sawValidationError && !sawProviderError;
        final int fPassed = passedDays, fRegen = aiRegenDays, fWarn = warningDays;
        inTxVoid(() -> {
            DietPlan finalPlan = planRepo.findById(planId).orElseThrow();
            int distinctSaved = (int) mealRepo.findByDietPlanIdOrderByPlanDateAscSortOrderAsc(planId).stream()
                .map(DietPlanMeal::getPlanDate).filter(Objects::nonNull).distinct().count();
            int total = finalPlan.getTotalDays() != null ? finalPlan.getTotalDays() : ctx.actualDuration();
            boolean complete = distinctSaved >= total && failedEntries.isEmpty();

            String bStatus = complete ? "COMPLETED"
                : (distinctSaved > 0 ? "PARTIALLY_GENERATED" : (onlyValidationErr ? "VALIDATION_FAILED" : "FAILED"));

            finalPlan.setDaysGenerated(distinctSaved);
            finalPlan.setBatchStatus(bStatus);
            finalPlan.setNotes(finalRationale);
            finalPlan.setLastGenerationError(complete ? null : truncateStr(finalErr, 1000));
            try {
                finalPlan.setFailedDates(failedEntries.isEmpty() ? null : objectMapper.writeValueAsString(failedEntries));
            } catch (Exception ignored) {}

            PlanValidationReport report = PlanValidationReport.builder()
                .overallStatus(complete ? (fWarn > 0 ? "WARNINGS" : "PASSED") : bStatus)
                .primarySource("AI")
                .totalDays(total)
                .passedDays(fPassed)
                .aiRegeneratedDays(fRegen)
                .ruleBasedFallbackDays(0)
                .warningDays(fWarn)
                .calorieTolerancePct(validationProps.getCalorieTolerancePct())
                .proteinTolerancePct(validationProps.getProteinTolerancePct())
                .carbsTolerancePct(validationProps.getCarbsTolerancePct())
                .fatTolerancePct(validationProps.getFatTolerancePct())
                .noRepeatWindowDays(windowSize)
                .detectedConditions(postValidator.detectConditionNames(ctx.aiContext()))
                .enforcedAllergens(ctx.aiContext().getAllergies() != null ? ctx.aiContext().getAllergies() : List.of())
                .globalWarnings(failedEntries.isEmpty() ? List.of() : List.of(failedEntries.size() + " date(s) failed generation/validation and require Resume."))
                .dayReports(dayReports)
                .build();
            try {
                finalPlan.setValidationReport(objectMapper.writeValueAsString(report));
            } catch (Exception ignored) {}

            planRepo.save(finalPlan);
            if (complete) {
                recordInitialAuditAndNotify(finalPlan, ctx.requesterUserId(), report.getOverallStatus(), total);
            }
        });
    }

    private void recordInitialAuditAndNotify(DietPlan plan, Long requesterUserId, String validationOverall, int actualDuration) {
        statusHistoryRepo.save(DietPlanStatusHistory.builder()
            .dietPlanId(plan.getId())
            .planVersion(1)
            .fromStatus(null)
            .toStatus(DietPlanStatus.PENDING_REVIEW)
            .changedByUserId(requesterUserId != null ? requesterUserId : plan.getPatientUserId())
            .action(plan.getGenerationSource() == GenerationSource.AI ? "AI_GENERATED" : "RULE_BASED_GENERATED")
            .notes("Plan generated via " + plan.getGenerationProvider() + " (" + plan.getGenerationModel() + ") in Pending Review status")
            .build());

        if (dietPlanReviewRepo != null) {
            dietPlanReviewRepo.save(DietPlanReview.builder()
                .dietPlanId(plan.getId())
                .planVersion(1)
                .patientUserId(plan.getPatientUserId())
                .reviewerUserId(requesterUserId != null ? requesterUserId : plan.getPatientUserId())
                .reviewerRole("SYSTEM")
                .reviewerName(plan.getGenerationSource() == GenerationSource.AI ? "AI Nutrition Engine" : "ICMR-NIN Rule-Based Catalog Engine")
                .reviewStatus("PENDING_REVIEW")
                .comments("Complete " + actualDuration + "-day clinical diet plan generated (" + plan.getGenerationSource() + "). Validation status: "
                    + validationOverall + ". Awaiting clinical review and authorization.")
                .build());
        }

        String notifBody = "A personalized " + actualDuration + "-day clinical diet calendar ("
            + (plan.getGenerationSource() == GenerationSource.AI ? "AI-generated" : "rule-based catalog")
            + ") was generated for your patient and is awaiting your review and approval.";
        if (plan.getDietitianUserId() != null) {
            try {
                notifService.send(plan.getDietitianUserId(), NotificationType.DIET_PLAN_UPDATED,
                    "New " + actualDuration + "-Day Diet Plan Awaiting Review", notifBody);
            } catch (Exception ignored) {}
        }
        if (plan.getDoctorUserId() != null) {
            try {
                notifService.send(plan.getDoctorUserId(), NotificationType.DIET_PLAN_UPDATED,
                    "New " + actualDuration + "-Day Diet Plan Awaiting Review", notifBody);
            } catch (Exception ignored) {}
        }
    }

    @SuppressWarnings("unused")
    private DietPlanResponse unusedPlaceholderMarker() { return null; }

    private record ValidatedPlanResult(
        AIMealGenerationService.GeneratedPlanPayload payload,
        PlanValidationReport report,
        GenerationSource finalSource,
        Map<String, String> daySources
    ) {}

    private ValidatedPlanResult validateAndRepairPlan(
            AIMealGenerationService.GeneratedPlanPayload rawPayload,
            AIMealGenerationService.PatientMealContext aiContext,
            List<LocalDate> targetDates,
            boolean aiActive,
            String fallbackReason,
            AllergenSafetyService.AllergyParseResult allergyParse) {

        Map<String, AIMealGenerationService.GeneratedDay> rawDayMap = indexPayloadDays(rawPayload);
        List<AIMealGenerationService.GeneratedDay> finalDays = new ArrayList<>();
        List<PlanValidationReport.DayValidationResult> dayReports = new ArrayList<>();
        Map<String, String> daySources = new LinkedHashMap<>();

        Deque<Set<String>> recentWindow = new ArrayDeque<>();
        int windowSize = Math.max(1, validationProps.getNoRepeatWindowDays());
        int maxRetries = Math.max(1, validationProps.getMaxRegenerationAttempts());

        int passedDays = 0;
        int aiRegenDays = 0;
        int ruleBasedFallbackDays = 0;
        int warningDays = 0;
        int aiDayCount = 0;

        for (int i = 0; i < targetDates.size(); i++) {
            LocalDate date = targetDates.get(i);
            String dateKey = date.toString();
            Set<String> recentDishSet = flattenRecentSet(recentWindow);

            AIMealGenerationService.GeneratedDay candidate = rawDayMap.get(dateKey);
            if (candidate == null && rawPayload != null && rawPayload.getDays() != null && i < rawPayload.getDays().size()) {
                candidate = rawPayload.getDays().get(i);
            }

            String daySource = aiActive ? "AI" : "RULE_BASED";
            String dayStatus = "PASSED";
            int retryCount = 0;
            List<String> violationsResolved = new ArrayList<>();

            var outcome = postValidator.validateDay(candidate, aiContext, recentDishSet, allergyParse);

            if (!outcome.isValid()) {
                violationsResolved.addAll(outcome.getViolations());

                if (aiActive && aiMealService != null) {
                    for (int attempt = 1; attempt <= maxRetries; attempt++) {
                        retryCount = attempt;
                        try {
                            AIMealGenerationService.PatientMealContext retryCtx = AIMealGenerationService.PatientMealContext.builder()
                                .patientId(aiContext.getPatientId())
                                .age(aiContext.getAge())
                                .gender(aiContext.getGender())
                                .weightKg(aiContext.getWeightKg())
                                .heightCm(aiContext.getHeightCm())
                                .bmi(aiContext.getBmi())
                                .dietaryPreference(aiContext.getDietaryPreference())
                                .allergies(aiContext.getAllergies())
                                .foodIntolerancesDislikes(aiContext.getFoodIntolerancesDislikes())
                                .healthConditions(aiContext.getHealthConditions())
                                .labDeficiencies(aiContext.getLabDeficiencies())
                                .currentMedications(aiContext.getCurrentMedications())
                                .activityLevel(aiContext.getActivityLevel())
                                .healthGoal(aiContext.getHealthGoal())
                                .targetCalories(aiContext.getTargetCalories())
                                .targetProteinG(aiContext.getTargetProteinG())
                                .targetCarbsG(aiContext.getTargetCarbsG())
                                .targetFatG(aiContext.getTargetFatG())
                                .targetFiberG(aiContext.getTargetFiberG())
                                .targetDates(List.of(date))
                                .recentMealNamesHistory(new ArrayList<>(recentDishSet))
                                .validationFeedback(outcome.getViolations())
                                .build();

                            var retryPayload = aiMealService.generateMealPlan(retryCtx);
                            AIMealGenerationService.GeneratedDay retriedDay = (retryPayload != null && retryPayload.getDays() != null && !retryPayload.getDays().isEmpty())
                                ? retryPayload.getDays().get(0) : null;
                            outcome = postValidator.validateDay(retriedDay, aiContext, recentDishSet, allergyParse);
                            if (retriedDay != null) {
                                candidate = retriedDay;
                            }
                            if (outcome.isValid()) {
                                dayStatus = "PASSED_AFTER_RETRY";
                                aiRegenDays++;
                                break;
                            } else {
                                for (String v : outcome.getViolations()) {
                                    if (!violationsResolved.contains(v)) violationsResolved.add(v);
                                }
                            }
                        } catch (Exception ex) {
                            log.warn("AI single-day retry {}/{} failed for {}: {}", attempt, maxRetries, dateKey, ex.getMessage());
                            String errMsg = "AI_RETRY_ERROR: " + ex.getMessage();
                            if (!violationsResolved.contains(errMsg)) violationsResolved.add(errMsg);
                        }
                    }
                }

                // If still invalid after retries (or if rule-based failed somehow), replace with rule-based catalog day
                if (!outcome.isValid()) {
                    candidate = ruleBasedGenerator.generateDayForDate(aiContext, date, i, recentDishSet);
                    outcome = postValidator.validateDay(candidate, aiContext, recentDishSet, allergyParse);
                    daySource = "RULE_BASED";
                    ruleBasedFallbackDays++;
                    if (outcome.isValid()) {
                        dayStatus = "REPLACED_WITH_RULE_BASED";
                    } else {
                        dayStatus = "PASSED_WITH_WARNINGS";
                        warningDays++;
                    }
                }
            } else {
                passedDays++;
            }

            if ("AI".equals(daySource)) {
                aiDayCount++;
            }

            if (candidate != null) {
                candidate.setDate(dateKey);
                finalDays.add(candidate);
            }
            daySources.put(dateKey, daySource);

            List<String> residualWarnings = new ArrayList<>(outcome.getWarnings());
            if (!outcome.isValid()) {
                residualWarnings.addAll(outcome.getViolations());
            } else if ("PASSED".equals(dayStatus) && !outcome.getWarnings().isEmpty()) {
                dayStatus = "PASSED_WITH_WARNINGS";
                warningDays++;
            }

            dayReports.add(PlanValidationReport.DayValidationResult.builder()
                .date(dateKey)
                .daySource(daySource)
                .status(dayStatus)
                .regenerationAttempts(retryCount)
                .actualCalories(outcome.getActualCalories())
                .targetCalories(aiContext.getTargetCalories())
                .actualProteinG(outcome.getActualProteinG())
                .targetProteinG(aiContext.getTargetProteinG())
                .actualCarbsG(outcome.getActualCarbsG())
                .targetCarbsG(aiContext.getTargetCarbsG())
                .actualFatG(outcome.getActualFatG())
                .targetFatG(aiContext.getTargetFatG())
                .actualFiberG(outcome.getActualFiberG())
                .actualSodiumMg(outcome.getActualSodiumMg())
                .violationsResolved(violationsResolved)
                .residualWarnings(residualWarnings)
                .build());

            recentWindow.addLast(outcome.getMainDishNamesLower() != null ? outcome.getMainDishNamesLower() : Collections.emptySet());
            while (recentWindow.size() > windowSize) {
                recentWindow.removeFirst();
            }
        }

        GenerationSource finalSource = (aiActive && aiDayCount > 0 && ruleBasedFallbackDays < aiDayCount)
            ? GenerationSource.AI
            : GenerationSource.RULE_BASED;
        String overallStatus = warningDays > 0
            ? "WARNINGS"
            : (ruleBasedFallbackDays > 0 || aiRegenDays > 0) ? "PASSED_WITH_FALLBACKS" : "PASSED";

        String effectiveFallbackReason = fallbackReason;
        List<String> globalWarnings = new ArrayList<>();
        if (allergyParse != null && allergyParse.hasUnparseable()) {
            globalWarnings.add("Unrecognized allergy tokens require dietitian review: "
                + String.join(", ", allergyParse.getUnparseableTokens()));
        }
        if (ruleBasedFallbackDays > 0 && aiDayCount > 0) {
            String hybridMsg = aiDayCount + " day(s) generated via AI and "
                + ruleBasedFallbackDays + " day(s) replaced by ICMR-NIN rule-based catalog after validation.";
            globalWarnings.add(hybridMsg);
            if (effectiveFallbackReason == null || effectiveFallbackReason.isBlank()) {
                effectiveFallbackReason = hybridMsg;
            }
        } else if (effectiveFallbackReason != null && !effectiveFallbackReason.isBlank() && finalSource == GenerationSource.RULE_BASED) {
            globalWarnings.add(effectiveFallbackReason);
        }

        PlanValidationReport report = PlanValidationReport.builder()
            .overallStatus(overallStatus)
            .primarySource(finalSource.name())
            .fallbackReason(effectiveFallbackReason)
            .totalDays(targetDates.size())
            .passedDays(passedDays)
            .aiRegeneratedDays(aiRegenDays)
            .ruleBasedFallbackDays(ruleBasedFallbackDays)
            .warningDays(warningDays)
            .calorieTolerancePct(validationProps.getCalorieTolerancePct())
            .proteinTolerancePct(validationProps.getProteinTolerancePct())
            .carbsTolerancePct(validationProps.getCarbsTolerancePct())
            .fatTolerancePct(validationProps.getFatTolerancePct())
            .noRepeatWindowDays(windowSize)
            .detectedConditions(postValidator.detectConditionNames(aiContext))
            .enforcedAllergens(aiContext.getAllergies() != null ? aiContext.getAllergies() : Collections.emptyList())
            .globalWarnings(globalWarnings)
            .dayReports(dayReports)
            .build();

        String rationale = rawPayload != null && rawPayload.getClinicalRationale() != null
            ? rawPayload.getClinicalRationale()
            : "Validated Indian clinical diet plan (" + finalSource + ").";
        return new ValidatedPlanResult(new AIMealGenerationService.GeneratedPlanPayload(rationale, finalDays), report, finalSource, daySources);
    }

    private Map<String, AIMealGenerationService.GeneratedDay> indexPayloadDays(AIMealGenerationService.GeneratedPlanPayload payload) {
        Map<String, AIMealGenerationService.GeneratedDay> dayMap = new HashMap<>();
        if (payload != null && payload.getDays() != null) {
            for (var d : payload.getDays()) {
                if (d.getDate() != null) {
                    String raw = d.getDate().trim();
                    dayMap.put(raw, d);
                    try {
                        java.util.regex.Matcher mat = java.util.regex.Pattern.compile("(\\d{4}-\\d{1,2}-\\d{1,2})").matcher(raw);
                        if (mat.find()) {
                            LocalDate pDate = LocalDate.parse(mat.group(1));
                            dayMap.put(pDate.toString(), d);
                        }
                    } catch (Exception ignored) {}
                }
            }
        }
        return dayMap;
    }

    private Set<String> flattenRecentSet(Deque<Set<String>> window) {
        Set<String> set = new HashSet<>();
        for (Set<String> s : window) {
            set.addAll(s);
        }
        return set;
    }

    private void saveValidatedMeals(
            DietPlan plan,
            AIMealGenerationService.GeneratedPlanPayload payload,
            List<LocalDate> targetDates,
            Map<String, String> daySources) {

        Map<String, AIMealGenerationService.GeneratedDay> dayMap = indexPayloadDays(payload);

        int globalOrder = 1;
        for (int i = 0; i < targetDates.size(); i++) {
            LocalDate date = targetDates.get(i);
            String dateKey = date.toString();
            AIMealGenerationService.GeneratedDay day = dayMap.get(dateKey);
            if (day == null && payload != null && payload.getDays() != null && i < payload.getDays().size()) {
                day = payload.getDays().get(i);
            }

            if (day != null && day.getMeals() != null) {
                if (!mealRepo.findByDietPlanIdAndPlanDateOrderBySortOrder(plan.getId(), date).isEmpty()) {
                    continue; // Duplicate prevention: do not overwrite already-saved date
                }
                List<AIMealGenerationService.GeneratedMeal> sortedMeals = new ArrayList<>(day.getMeals());
                sortedMeals.sort(Comparator.comparingInt(m -> MEAL_TYPE_ORDER.getOrDefault(m.getMealType(), 99)));
                String sourceForDay = daySources != null ? daySources.getOrDefault(dateKey, "RULE_BASED") : "RULE_BASED";

                for (var m : sortedMeals) {
                    String safeDishName = m.getMealName() != null
                        ? m.getMealName().replaceFirst("^(?i)Day\\s*\\d+\\s*([•\\-–—:.]\\s*)?", "").trim()
                        : "Balanced Meal";

                    int categoryOrder = MEAL_TYPE_ORDER.getOrDefault(m.getMealType(), globalOrder++);

                    DietPlanMeal meal = DietPlanMeal.builder()
                        .dietPlan(plan)
                        .planDate(date)
                        .dayOfWeek(date.getDayOfWeek().name())
                        .mealType(m.getMealType())
                        .mealName(safeDishName)
                        .scheduledTime(m.getScheduledTime())
                        .cookingInstructions(m.getCookingInstructions())
                        .estimatedCalories(m.getEstimatedCalories())
                        .clinicalSuitabilityExplanation(truncateStr(m.getClinicalSuitabilityExplanation(), 490))
                        .notes(day.getRegionalTheme() != null ? "Theme: " + day.getRegionalTheme() + " [" + sourceForDay + "]" : null)
                        .trackingStatus("PENDING")
                        .eaten(false)
                        .sortOrder(categoryOrder)
                        .build();
                    meal = mealRepo.save(meal);

                    if (m.getItems() != null) {
                        for (var it : m.getItems()) {
                            double qty = it.getQuantityG() > 0 ? it.getQuantityG() : 100.0;
                            var nutrientProfile = foodCompositionService != null
                                ? foodCompositionService.resolveNutrients(it.getFoodName(), qty)
                                : null;
                            if (nutrientProfile != null && nutrientProfile.isUnmatched()
                                    && it.getIngredients() != null && !it.getIngredients().isEmpty()) {
                                var ingredientProfile = foodCompositionService.resolveNutrientsFromIngredients(
                                    it.getFoodName(), it.getIngredients(), qty);
                                if (ingredientProfile != null && (!ingredientProfile.isUnmatched() || ingredientProfile.getCalories() != null)) {
                                    nutrientProfile = ingredientProfile;
                                }
                            }

                            Double cals = null, prot = null, carbs = null, fat = null, fib = null, sod = null;
                            boolean unmatched;
                            Long foodItemId = null;
                            String resolvedName = truncateStr(it.getFoodName(), 250);

                            if (nutrientProfile != null && !nutrientProfile.isUnmatched() && nutrientProfile.getCalories() != null) {
                                foodItemId = nutrientProfile.getFoodItemId();
                                resolvedName = truncateStr(nutrientProfile.getFoodName(), 250);
                                qty = nutrientProfile.getQuantityG();
                                cals = nutrientProfile.getCalories();
                                prot = nutrientProfile.getProteinG();
                                carbs = nutrientProfile.getCarbsG();
                                fat = nutrientProfile.getFatG();
                                fib = nutrientProfile.getFiberG();
                                sod = nutrientProfile.getSodiumMg();
                                unmatched = false;
                            } else {
                                // Only resolve curated catalog items when daySource == RULE_BASED; never invent AI macros
                                double[] catalogMacros = "RULE_BASED".equals(sourceForDay)
                                    ? ruleBasedGenerator.resolveCatalogOrDbMacros(it.getFoodName(), qty)
                                    : null;
                                if (catalogMacros != null) {
                                    cals = catalogMacros[0];
                                    prot = catalogMacros[1];
                                    carbs = catalogMacros[2];
                                    fat = catalogMacros[3];
                                    fib = catalogMacros[4];
                                    sod = catalogMacros[5];
                                    unmatched = false;
                                } else {
                                    unmatched = true;
                                }
                            }

                            String ingredientsJson = null;
                            if (it.getIngredients() != null && !it.getIngredients().isEmpty()) {
                                try {
                                    ingredientsJson = objectMapper.writeValueAsString(it.getIngredients());
                                } catch (Exception e) {
                                    log.warn("Failed to serialize ingredients to JSON", e);
                                }
                            }

                            String itemNotes = it.getNotes() != null
                                ? truncateStr(it.getNotes(), 250)
                                : (unmatched ? "Unmatched in food composition database; clinical review required" : "ICMR-NIN verified");

                            MealItem item = MealItem.builder()
                                .dietPlanMeal(meal)
                                .foodItemId(foodItemId)
                                .foodName(resolvedName != null ? resolvedName : "Planned Item")
                                .quantityG(qty)
                                .servingDescription(truncateStr(it.getServingDescription() != null ? it.getServingDescription() : (qty + "g"), 250))
                                .calories(cals)
                                .proteinG(prot)
                                .carbsG(carbs)
                                .fatG(fat)
                                .fiberG(fib)
                                .sodiumMg(sod)
                                .unmatchedIngredient(unmatched)
                                .notes(itemNotes)
                                .ingredientsJson(ingredientsJson)
                                .build();
                            itemRepo.save(item);
                        }
                    }
                }
            }
        }
    }

    // =========================================================================
    // 2. GENERATE / REGENERATE MEALS FOR AN INDIVIDUAL CALENDAR DATE
    // =========================================================================

    @Transactional
    public DietPlanResponse generateOrRegenerateDate(Long patientUserId, Long requesterUserId, LocalDate targetDate) {
        log.info("Regenerating single date meals for patient ID {} on date {}", patientUserId, targetDate);

        DietPlan plan = planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.APPROVED)
            .or(() -> planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.UNDER_REVIEW))
            .or(() -> planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.PENDING_REVIEW))
            .or(() -> planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.SUBMITTED))
            .or(() -> planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.CHANGES_REQUESTED))
            .orElse(null);

        if (plan == null) {
            log.info("No active or pending plan found for patient ID {}. Generating new 30-day plan starting {}", patientUserId, targetDate);
            return generateAiPlan(patientUserId, requesterUserId, 30, targetDate);
        }

        return regenerateDateForPlan(plan, requesterUserId, targetDate);
    }

    private DietPlanResponse regenerateDateForPlan(DietPlan plan, Long requesterUserId, LocalDate targetDate) {
        Long patientUserId = plan.getPatientUserId();
        if (plan.getStatus() == DietPlanStatus.APPROVED) {
            User requester = requesterUserId != null ? userRepo.findById(requesterUserId).orElse(null) : null;
            boolean isClinician = requester != null && (requester.getRole() == Role.DIETITIAN || requester.getRole() == Role.DOCTOR || requester.getRole() == Role.ADMIN);
            if (!isClinician) {
                throw new BadRequestException("Approved diet plans are clinically locked. To update meals, generate a new plan or request a clinician revision.");
            }
            assertClinicianCanReview(requester, plan);
            // Preserve the active APPROVED plan untouched and modify a new PENDING_REVIEW version instead
            plan = createPlanVersion(plan, requesterUserId, "Regenerated meals for " + targetDate);
        } else if (requesterUserId != null && !requesterUserId.equals(plan.getDietitianUserId()) && !requesterUserId.equals(plan.getPatientUserId())) {
            throw new ForbiddenException("Cannot regenerate meals for a plan not assigned to you");
        }

        PatientProfile profile = patientRepo.findByUserId(patientUserId).orElse(null);

        // Gather biometrics & targets
        double weight = (profile != null && profile.getWeightKg() != null && profile.getWeightKg() > 20.0) ? profile.getWeightKg() : 65.0;
        double height = (profile != null && profile.getHeightCm() != null && profile.getHeightCm() > 50.0) ? profile.getHeightCm() : 165.0;
        int age = 30;
        if (profile != null && profile.getDateOfBirth() != null) {
            age = java.time.Period.between(profile.getDateOfBirth(), LocalDate.now()).getYears();
        }
        Gender gender = (profile != null && profile.getGender() != null) ? profile.getGender() : Gender.FEMALE;
        ActivityLevel activity = (profile != null && profile.getActivityLevel() != null) ? profile.getActivityLevel() : ActivityLevel.LIGHTLY_ACTIVE;
        String healthGoal = (profile != null && profile.getHealthGoals() != null) ? profile.getHealthGoals() : "MAINTENANCE";
        double bmi = (height > 0) ? (weight / Math.pow(height / 100.0, 2)) : 22.0;

        // Context non-repetition: gather meals from preceding and succeeding dates on this plan
        List<String> adjacentMeals = new ArrayList<>();
        Set<String> adjacentSet = new LinkedHashSet<>();
        int window = Math.max(1, validationProps.getNoRepeatWindowDays());
        for (int offset = -window; offset <= window; offset++) {
            if (offset == 0) continue;
            mealRepo.findByDietPlanIdAndPlanDateOrderBySortOrder(plan.getId(), targetDate.plusDays(offset))
                .forEach(m -> {
                    if (m.getMealName() != null) {
                        adjacentMeals.add(m.getMealName());
                        adjacentSet.add(m.getMealName().toLowerCase(Locale.ROOT));
                    }
                });
        }

        String allergiesStr = profile != null ? profile.getAllergies() : null;
        AllergenSafetyService.AllergyParseResult allergyParse = allergenSafetyService.parsePatientAllergies(allergiesStr);
        List<String> allergies = new ArrayList<>(allergyParse.getAllergenIds());

        List<String> conds = new ArrayList<>();
        if (profile != null && profile.getDiagnosedConditions() != null && !profile.getDiagnosedConditions().isBlank()) {
            conds.add(profile.getDiagnosedConditions());
        }
        if (profile != null && profile.getBloodPressure() != null && !profile.getBloodPressure().isBlank()) {
            conds.add("Blood Pressure: " + profile.getBloodPressure());
        }
        if (conditionRepo != null) {
            try {
                var stored = conditionRepo.findByPatientUserIdAndActiveTrue(patientUserId);
                if (stored != null) {
                    stored.forEach(c -> {
                        if (c.getConditionName() != null && !c.getConditionName().isBlank()) conds.add(c.getConditionName());
                    });
                }
            } catch (Exception ignored) {}
        }

        AIMealGenerationService.PatientMealContext ctx = AIMealGenerationService.PatientMealContext.builder()
            .patientId(patientUserId)
            .age(age)
            .gender(gender.name())
            .weightKg(weight)
            .heightCm(height)
            .bmi(bmi)
            .dietaryPreference(profile != null && profile.getDietaryPreference() != null ? profile.getDietaryPreference() : "VEGETARIAN")
            .allergies(allergies)
            .foodIntolerancesDislikes(profile != null ? profile.getFoodIntolerances() : null)
            .healthConditions(conds)
            .labDeficiencies(Collections.emptyList())
            .currentMedications(profile != null ? profile.getCurrentMedications() : null)
            .activityLevel(activity.name())
            .healthGoal(healthGoal)
            .targetCalories(plan.getTargetCalories() != null ? plan.getTargetCalories() : 2000.0)
            .targetProteinG(plan.getTargetProteinG() != null ? plan.getTargetProteinG() : 60.0)
            .targetCarbsG(plan.getTargetCarbsG() != null ? plan.getTargetCarbsG() : 250.0)
            .targetFatG(plan.getTargetFatG() != null ? plan.getTargetFatG() : 55.0)
            .targetFiberG(plan.getTargetFiberG() != null ? plan.getTargetFiberG() : 30.0)
            .targetDates(List.of(targetDate))
            .recentMealNamesHistory(adjacentMeals)
            .build();

        boolean aiActive = aiMealService != null && aiConfig != null && aiConfig.isConfiguredAndEnabled()
            && plan.getGenerationSource() != GenerationSource.RULE_BASED;
        AIMealGenerationService.GeneratedPlanPayload initialPayload;
        String fallbackReason = null;
        if (aiActive && privacyConsentService != null) {
            try {
                privacyConsentService.assertAiProcessingAllowed(patientUserId);
            } catch (ForbiddenException consentEx) {
                aiActive = false;
                fallbackReason = "AI processing opted out under patient DPDP consent; used rule-based catalog";
            }
        }
        if (aiActive) {
            try {
                initialPayload = aiMealService.generateMealPlan(ctx);
            } catch (Exception e) {
                log.warn("AI single-date regeneration failed for {} on {}: {}. Using rule-based catalog.", patientUserId, targetDate, e.getMessage());
                aiActive = false;
                fallbackReason = "AI single-date regeneration failed: " + e.getMessage();
                initialPayload = ruleBasedGenerator.generatePlan(ctx, window);
            }
        } else {
            if (fallbackReason == null) {
                fallbackReason = plan.getGenerationSource() == GenerationSource.RULE_BASED
                    ? "Rule-based catalog generator used for date"
                    : ((aiConfig != null && aiConfig.getUnavailableReason() != null)
                        ? aiConfig.getUnavailableReason()
                        : "Rule-based catalog generator used for date");
            }
            initialPayload = ruleBasedGenerator.generatePlan(ctx, window);
        }

        ValidatedPlanResult validated = validateAndRepairPlan(initialPayload, ctx, List.of(targetDate), aiActive, fallbackReason, allergyParse);

        // Delete existing meals for this date only (and legacy DAY_N entries matching targetDate if present)
        List<DietPlanMeal> existingDateMeals = mealRepo.findByDietPlanIdAndPlanDateOrderBySortOrder(plan.getId(), targetDate);
        if (!existingDateMeals.isEmpty()) {
            List<Long> existingIds = existingDateMeals.stream().map(DietPlanMeal::getId).toList();
            itemRepo.findByDietPlanMealIdIn(existingIds).forEach(itemRepo::delete);
            mealRepo.deleteAll(existingDateMeals);
        }

        // Save validated date meals
        saveValidatedMeals(plan, validated.payload(), List.of(targetDate), validated.daySources());

        planRepo.save(plan);
        return toResponse(plan);
    }

    // =========================================================================
    // 3. CALENDAR MONTH SUMMARY API
    // =========================================================================

    public CalendarMonthResponse getCalendarMonth(Long patientUserId, int year, int month) {
        return getCalendarMonth(patientUserId, year, month, true);
    }

    public CalendarMonthResponse getCalendarMonth(Long patientUserId, int year, int month, boolean approvedOnly) {
        return getCalendarMonth(patientUserId, year, month, null, approvedOnly);
    }

    public CalendarMonthResponse getCalendarMonth(Long patientUserId, int year, int month, Long planId, boolean approvedOnly) {
        LocalDate startOfMonth = LocalDate.of(year, month, 1);
        LocalDate endOfMonth = startOfMonth.plusMonths(1).minusDays(1);

        Optional<DietPlan> optPlan;
        if (planId != null) {
            optPlan = planRepo.findById(planId).filter(p -> Objects.equals(p.getPatientUserId(), patientUserId));
        } else {
            DietPlan latest = resolveDisplayPlanEntity(patientUserId, approvedOnly);
            optPlan = Optional.ofNullable(latest);
        }

        List<CalendarMonthResponse.CalendarDaySummary> days = new ArrayList<>();

        if (optPlan.isEmpty()) {
            // Return empty grid for month
            LocalDate cur = startOfMonth;
            while (!cur.isAfter(endOfMonth)) {
                days.add(CalendarMonthResponse.CalendarDaySummary.builder()
                    .date(cur)
                    .hasPlan(false)
                    .planStatus(null)
                    .dailyReviewStatus(null)
                    .trackingStatus("NONE")
                    .mealCount(0)
                    .completedMealCount(0)
                    .totalCalories(0.0)
                    .totalProteinG(0.0)
                    .totalCarbsG(0.0)
                    .totalFatG(0.0)
                    .totalFiberG(0.0)
                    .build());
                cur = cur.plusDays(1);
            }
            return CalendarMonthResponse.builder()
                .year(year)
                .month(month)
                .days(days)
                .build();
        }

        DietPlan plan = optPlan.get();
        List<DietPlanMeal> monthMeals = mealRepo.findByDietPlanIdAndPlanDateBetweenOrderByPlanDateAscSortOrderAsc(
            plan.getId(), startOfMonth, endOfMonth);

        Map<LocalDate, List<DietPlanMeal>> dateMealMap = monthMeals.stream()
            .filter(m -> m.getPlanDate() != null)
            .collect(Collectors.groupingBy(DietPlanMeal::getPlanDate));

        Map<LocalDate, DailyMealReview> reviewMap = Collections.emptyMap();
        if (dailyReviewRepo != null) {
            try {
                List<DailyMealReview> planReviews = dailyReviewRepo.findByPatientUserIdAndDietPlanIdAndPlanDateBetween(
                    patientUserId, plan.getId(), startOfMonth, endOfMonth);
                if (planReviews.isEmpty()) {
                    planReviews = dailyReviewRepo.findByPatientUserIdAndPlanDateBetween(patientUserId, startOfMonth, endOfMonth)
                        .stream()
                        .filter(r -> r.getDietPlanId() == null || Objects.equals(r.getDietPlanId(), plan.getId()))
                        .toList();
                }
                reviewMap = planReviews.stream()
                    .collect(Collectors.toMap(DailyMealReview::getPlanDate, r -> r, (r1, r2) -> r1));
            } catch (Exception e) {
                log.warn("Failed to fetch daily reviews for calendar: {}", e.getMessage());
            }
        }

        List<DietPlanMeal> templateMeals = Collections.emptyList();
        if (dateMealMap.isEmpty()) {
            templateMeals = mealRepo.findByDietPlanIdOrderBySortOrder(plan.getId()).stream()
                .filter(m -> m.getPlanDate() == null)
                .toList();
        }

        List<Long> monthMealIds = (monthMeals.isEmpty() ? templateMeals : monthMeals).stream()
            .map(DietPlanMeal::getId).filter(Objects::nonNull).toList();
        Map<Long, List<MealItem>> monthItemsByMealId = monthMealIds.isEmpty()
            ? Collections.emptyMap()
            : itemRepo.findByDietPlanMealIdIn(monthMealIds).stream()
                .collect(Collectors.groupingBy(it -> it.getDietPlanMeal().getId()));

        LocalDate cur = startOfMonth;
        while (!cur.isAfter(endOfMonth)) {
            List<DietPlanMeal> dMeals = dateMealMap.getOrDefault(cur, Collections.emptyList());
            if (dMeals.isEmpty() && !templateMeals.isEmpty()
                    && (plan.getStartDate() == null || !cur.isBefore(plan.getStartDate()))
                    && (plan.getEndDate() == null || !cur.isAfter(plan.getEndDate()))) {
                dMeals = templateMeals;
            }
            boolean hasPlanForDay = !dMeals.isEmpty();

            int mealCount = dMeals.size();
            int completedCount = (int) dMeals.stream().filter(DietPlanMeal::isEaten).count();

            String trackingStatus = "NONE";
            if (hasPlanForDay) {
                if (completedCount == mealCount && mealCount > 0) {
                    trackingStatus = "COMPLETED";
                } else if (completedCount > 0) {
                    trackingStatus = "PARTIAL";
                } else {
                    trackingStatus = "PENDING";
                }
            }

            double totalCals = 0;
            double totalProt = 0;
            double totalCarbs = 0;
            double totalFat = 0;
            double totalFib = 0;

            for (DietPlanMeal m : dMeals) {
                var items = monthItemsByMealId.getOrDefault(m.getId(), Collections.emptyList());
                for (var it : items) {
                    totalCals += it.getCalories() != null ? it.getCalories() : 0;
                    totalProt += it.getProteinG() != null ? it.getProteinG() : 0;
                    totalCarbs += it.getCarbsG() != null ? it.getCarbsG() : 0;
                    totalFat += it.getFatG() != null ? it.getFatG() : 0;
                    totalFib += it.getFiberG() != null ? it.getFiberG() : 0;
                }
            }

            DailyMealReview dmr = reviewMap.get(cur);
            String dailyReviewStatus = dmr != null ? dmr.getStatus() : (hasPlanForDay ? "PENDING" : null);

            days.add(CalendarMonthResponse.CalendarDaySummary.builder()
                .date(cur)
                .hasPlan(hasPlanForDay)
                .dietPlanId(hasPlanForDay ? plan.getId() : null)
                .planStatus(hasPlanForDay ? plan.getStatus().name() : null)
                .dailyReviewStatus(dailyReviewStatus)
                .trackingStatus(trackingStatus)
                .mealCount(mealCount)
                .completedMealCount(completedCount)
                .totalCalories(Math.round(totalCals * 10.0) / 10.0)
                .totalProteinG(Math.round(totalProt * 10.0) / 10.0)
                .totalCarbsG(Math.round(totalCarbs * 10.0) / 10.0)
                .totalFatG(Math.round(totalFat * 10.0) / 10.0)
                .totalFiberG(Math.round(totalFib * 10.0) / 10.0)
                .build());

            cur = cur.plusDays(1);
        }

        return CalendarMonthResponse.builder()
            .year(year)
            .month(month)
            .days(days)
            .build();
    }

    // =========================================================================
    // 4. GET MEALS FOR A SPECIFIC CALENDAR DATE
    // =========================================================================

    public List<DietPlanMealResponse> getMealsForDate(Long patientUserId, LocalDate date) {
        return getMealsForDate(patientUserId, date, true);
    }

    public List<DietPlanMealResponse> getMealsForDate(Long patientUserId, LocalDate date, boolean approvedOnly) {
        return getMealsForDate(patientUserId, date, null, approvedOnly);
    }

    public List<DietPlanMealResponse> getMealsForDate(Long patientUserId, LocalDate date, Long planId, boolean approvedOnly) {
        Optional<DietPlan> optPlan;
        if (planId != null) {
            optPlan = planRepo.findById(planId).filter(p -> Objects.equals(p.getPatientUserId(), patientUserId));
        } else {
            optPlan = Optional.ofNullable(resolveDisplayPlanEntity(patientUserId, approvedOnly));
        }
        if (optPlan.isEmpty()) {
            return Collections.emptyList();
        }

        DietPlan plan = optPlan.get();
        List<DietPlanMeal> meals = mealRepo.findByDietPlanIdAndPlanDateOrderBySortOrder(plan.getId(), date);
        if (meals.isEmpty()
                && (plan.getStartDate() == null || !date.isBefore(plan.getStartDate()))
                && (plan.getEndDate() == null || !date.isAfter(plan.getEndDate()))) {
            meals = mealRepo.findByDietPlanIdOrderBySortOrder(plan.getId()).stream()
                .filter(m -> m.getPlanDate() == null)
                .toList();
        }
        return toMealResponseList(meals);
    }

    // =========================================================================
    // 5. TRACK ACTUAL MEAL INTAKE (EATEN, REPLACED, SKIPPED)
    // =========================================================================

    @Transactional
    public DietPlanMealResponse trackMeal(Long mealId, Long patientUserId, MealTrackRequest req) {
        DietPlanMeal meal = mealRepo.findById(mealId)
            .orElseThrow(() -> new ResourceNotFoundException("Meal not found with ID: " + mealId));

        if (!meal.getDietPlan().getPatientUserId().equals(patientUserId)) {
            throw new ForbiddenException("Cannot track meals belonging to another patient");
        }
        if (meal.getDietPlan().getStatus() != DietPlanStatus.APPROVED) {
            throw new BadRequestException("Cannot track meals on an unapproved diet plan. Only clinician-approved plans can be tracked.");
        }

        String previousStatus = meal.getTrackingStatus();
        String mode = (req.getTrackingStatus() != null) ? req.getTrackingStatus().toUpperCase() : "COMPLETED";

        if ("COMPLETED".equals(mode)) {
            meal.setTrackingStatus("COMPLETED");
            meal.setEaten(true);
            meal.setActualFood(meal.getMealName());
            meal.setDeviationReason(null);
        } else if ("REPLACED".equals(mode)) {
            meal.setTrackingStatus("REPLACED");
            meal.setEaten(false);
            meal.setActualFood(truncateStr(req.getActualFood() != null ? req.getActualFood() : "Alternative Meal", 250));
            meal.setDeviationReason(truncateStr(req.getDeviationReason() != null ? req.getDeviationReason() : "Substituted food", 495));
        } else if ("SKIPPED".equals(mode)) {
            meal.setTrackingStatus("SKIPPED");
            meal.setEaten(false);
            meal.setActualFood(null);
            meal.setDeviationReason(req.getDeviationReason() != null ? req.getDeviationReason() : "Patient skipped meal");
        } else {
            // UNLOGGED / RESET
            mode = "PENDING";
            meal.setTrackingStatus("PENDING");
            meal.setEaten(false);
            meal.setActualFood(null);
            meal.setDeviationReason(null);
        }

        meal = mealRepo.save(meal);
        if (mealStatusHistoryRepo != null) {
            try {
                mealStatusHistoryRepo.save(MealStatusHistory.builder()
                    .dietPlanMealId(meal.getId())
                    .patientUserId(patientUserId)
                    .previousStatus(previousStatus)
                    .newStatus(mode)
                    .actualFood(truncateStr(meal.getActualFood(), 500))
                    .reason(truncateStr(meal.getDeviationReason(), 500))
                    .changedAt(LocalDateTime.now())
                    .build());
            } catch (Exception e) {
                log.warn("Failed to save MealStatusHistory for meal {}: {}", meal.getId(), e.getMessage());
            }
        }
        return toMealResponse(meal);
    }

    // =========================================================================
    // 6. UPDATE / EDIT MEAL
    // =========================================================================

    @Transactional
    public DietPlanMealResponse updateMealDetails(Long mealId, Long requesterUserId, MealUpdateRequest req) {
        DietPlanMeal meal = mealRepo.findById(mealId)
            .orElseThrow(() -> new ResourceNotFoundException("Meal not found with ID: " + mealId));
        DietPlan plan = meal.getDietPlan();
        assertPlanModificationAccess(plan, requesterUserId);
        if (plan.getStatus() == DietPlanStatus.APPROVED) {
            throw new BadRequestException("Approved diet plans are immutable; create a new plan version or edit through clinician meal revision instead.");
        }

        if (req.getMealName() != null && !req.getMealName().isBlank()) {
            meal.setMealName(req.getMealName());
        }
        if (req.getScheduledTime() != null) {
            meal.setScheduledTime(req.getScheduledTime());
        }
        if (req.getCookingInstructions() != null) {
            meal.setCookingInstructions(req.getCookingInstructions());
        }
        if (req.getNotes() != null) {
            meal.setNotes(req.getNotes());
        }

        // Check if requester is dietitian
        User requester = userRepo.findById(requesterUserId).orElse(null);
        if (requester != null && requester.getRole() == Role.DIETITIAN) {
            meal.setReviewedByDietitian(true);
        }

        meal = mealRepo.save(meal);

        if (req.getItems() != null && !req.getItems().isEmpty()) {
            itemRepo.findByDietPlanMealId(meal.getId()).forEach(itemRepo::delete);
            for (var it : req.getItems()) {
                String foodDesc = it.getFoodName() != null ? it.getFoodName() : "Food item";
                Double qtyG = it.getQuantityG() != null && it.getQuantityG() > 0 ? it.getQuantityG() : 100.0;
                var nutrientProfile = foodCompositionService.resolveNutrients(foodDesc, qtyG);
                MealItem item = MealItem.builder()
                    .dietPlanMeal(meal)
                    .foodItemId(nutrientProfile.getFoodItemId())
                    .foodName(nutrientProfile.getFoodName())
                    .quantityG(nutrientProfile.getQuantityG())
                    .servingDescription("1 portion")
                    .calories(nutrientProfile.getCalories())
                    .proteinG(nutrientProfile.getProteinG())
                    .carbsG(nutrientProfile.getCarbsG())
                    .fatG(nutrientProfile.getFatG())
                    .fiberG(nutrientProfile.getFiberG())
                    .sodiumMg(nutrientProfile.getSodiumMg())
                    .unmatchedIngredient(nutrientProfile.isUnmatched())
                    .notes(nutrientProfile.isUnmatched() ? "Manual edit - review required" : "ICMR-NIN verified")
                    .build();
                itemRepo.save(item);
            }
        }

        return toMealResponse(meal);
    }

    // =========================================================================
    // 7. CLINICAL REVIEW, APPROVAL, REJECTION & VERSION WORKFLOW
    // =========================================================================

    public void assertClinicianCanReview(User clinician, DietPlan plan) {
        if (clinician.getRole() == Role.ADMIN) return;

        if (clinician.getRole() == Role.DOCTOR) {
            if (doctorPatientRepo != null) {
                boolean isAssigned = doctorPatientRepo.findByDoctorUserIdAndPatientUserId(clinician.getId(), plan.getPatientUserId())
                    .map(com.nutrisphere.assignment.DoctorPatient::isActive).orElse(false);
                if (!isAssigned) {
                    isAssigned = doctorPatientRepo.findByPatientUserIdAndActiveTrue(plan.getPatientUserId())
                        .stream().anyMatch(a -> a.getDoctorUserId().equals(clinician.getId()));
                }
                if (!isAssigned) {
                    throw new ForbiddenException("Doctor is not actively assigned to this patient. Only assigned clinicians or admins may review this plan.");
                }
            } else if (plan.getDoctorUserId() != null && !plan.getDoctorUserId().equals(clinician.getId())) {
                throw new ForbiddenException("Doctor is not actively assigned to this patient. Only assigned clinicians or admins may review this plan.");
            }
            return;
        }

        if (clinician.getRole() == Role.DIETITIAN) {
            if (dietitianPatientRepo != null) {
                boolean isAssigned = dietitianPatientRepo.findByDietitianUserIdAndPatientUserId(clinician.getId(), plan.getPatientUserId())
                    .map(com.nutrisphere.assignment.DietitianPatient::isActive).orElse(false);
                if (!isAssigned) {
                    isAssigned = dietitianPatientRepo.findByPatientUserIdAndActiveTrue(plan.getPatientUserId())
                        .stream().anyMatch(a -> a.getDietitianUserId().equals(clinician.getId()));
                }
                if (!isAssigned) {
                    throw new ForbiddenException("Dietitian is not actively assigned to this patient. Only assigned clinicians or admins may review this plan.");
                }
            } else if (plan.getDietitianUserId() != null && !plan.getDietitianUserId().equals(clinician.getId())) {
                throw new ForbiddenException("Dietitian is not actively assigned to this patient. Only assigned clinicians or admins may review this plan.");
            }
            return;
        }

        throw new ForbiddenException("Only users with role DOCTOR, DIETITIAN, or ADMIN are authorized to review diet plans.");
    }

    /** Only the plan's patient or its responsible dietitian may modify it. */
    private void assertPlanModificationAccess(DietPlan plan, Long currentUserId) {
        if (java.util.Objects.equals(plan.getPatientUserId(), currentUserId)) return;
        if (java.util.Objects.equals(plan.getDietitianUserId(), currentUserId)) return;
        throw new ForbiddenException("You are not allowed to modify this diet plan");
    }

    /** Unassigned plans can be claimed by the reviewing clinician; assigned plans only by their dietitian. */
    private void assertPlanReviewAccess(DietPlan plan, Long clinicianUserId) {
        if (plan.getDietitianUserId() != null && !plan.getDietitianUserId().equals(clinicianUserId)) {
            throw new ForbiddenException("Only the plan's assigned dietitian can review this diet plan");
        }
    }

    @Transactional
    public DietPlanResponse approvePlan(Long planId, Long clinicianUserId, PlanApprovalRequest req) {
        DietPlan plan = planRepo.findById(planId)
            .orElseThrow(() -> new ResourceNotFoundException("Diet plan not found with ID: " + planId));

        User clinician = userRepo.findById(clinicianUserId)
            .orElseThrow(() -> new ResourceNotFoundException("Clinician user not found with ID: " + clinicianUserId));

        if (req != null && Boolean.FALSE.equals(req.getApproved())) {
            throw new BadRequestException("Set approved=true to approve a diet plan, or use request-changes / reject.");
        }

        assertClinicianCanReview(clinician, plan);
        if (plan.getDietitianUserId() == null && clinician.getRole() == Role.DIETITIAN) {
            plan.setDietitianUserId(clinicianUserId);
        }

        DietPlanStatus fromStatus = plan.getStatus();
        if (fromStatus == DietPlanStatus.REJECTED || fromStatus == DietPlanStatus.ARCHIVED) {
            throw new BadRequestException("Rejected or archived plans cannot be approved directly. Resubmit or create a new version.");
        }
        plan.setStatus(DietPlanStatus.APPROVED);
        plan.setApprovedAt(LocalDateTime.now());
        plan.setApprovedBy(clinicianUserId);
        plan.setApprovedByRole(clinician.getRole().name());
        plan.setApprovedByName(clinician.getFullName());

        String approvalNotes = req != null && req.getNotes() != null && !req.getNotes().isBlank()
            ? req.getNotes().trim() : "Plan clinically reviewed and authorized for active implementation.";
        plan.setReviewComments(approvalNotes);

        if (clinician.getRole() == Role.DOCTOR) {
            plan.setDoctorReviewStatus("APPROVED");
            plan.setDoctorNotes((plan.getDoctorNotes() != null ? plan.getDoctorNotes() + "\n\n" : "") + "Doctor Approval: " + approvalNotes);
        } else if (clinician.getRole() == Role.DIETITIAN) {
            plan.setDietitianReviewStatus("APPROVED");
            plan.setDietitianNotes((plan.getDietitianNotes() != null ? plan.getDietitianNotes() + "\n\n" : "") + "Dietitian Approval: " + approvalNotes);
        }
        plan = planRepo.save(plan);
        final Long currentApprovedId = plan.getId();
        final Long currentPatientId = plan.getPatientUserId();

        // Archive any prior approved plans for this patient so only this newly approved plan is active
        planRepo.findByPatientUserIdAndStatusOrderByCreatedAtDesc(currentPatientId, DietPlanStatus.APPROVED)
            .stream()
            .filter(p -> !p.getId().equals(currentApprovedId))
            .forEach(prevApproved -> {
                prevApproved.setStatus(DietPlanStatus.ARCHIVED);
                planRepo.save(prevApproved);
            });

        statusHistoryRepo.save(DietPlanStatusHistory.builder()
            .dietPlanId(plan.getId())
            .planVersion(plan.getVersion() != null ? plan.getVersion() : 1)
            .fromStatus(fromStatus)
            .toStatus(DietPlanStatus.APPROVED)
            .changedByUserId(clinicianUserId)
            .changedByRole(clinician.getRole().name())
            .changedByName(clinician.getFullName())
            .action("APPROVED")
            .notes(approvalNotes)
            .reviewComments(approvalNotes)
            .build());

        if (dietPlanReviewRepo != null) {
            dietPlanReviewRepo.save(DietPlanReview.builder()
                .dietPlanId(plan.getId())
                .planVersion(plan.getVersion() != null ? plan.getVersion() : 1)
                .patientUserId(plan.getPatientUserId())
                .reviewerUserId(clinicianUserId)
                .reviewerRole(clinician.getRole().name())
                .reviewerName(clinician.getFullName())
                .reviewStatus("APPROVED")
                .comments(approvalNotes)
                .build());
        }

        try {
            notifService.send(plan.getPatientUserId(), NotificationType.DIET_PLAN_APPROVED,
                "Clinical Diet Plan Approved",
                "Your clinical diet plan (Version " + (plan.getVersion() != null ? plan.getVersion() : 1) + ") has been approved by " + clinician.getRole() + " " + clinician.getFullName() + " and is now your active nutrition calendar.");
        } catch (Exception ignored) {}

        // Synchronize active nutrition targets on patient profile ONLY upon clinical approval
        final DietPlan approvedPlan = plan;
        patientRepo.findByUserId(currentPatientId).ifPresent(profile -> {
            if (approvedPlan.getTargetCalories() != null) {
                profile.setTargetDailyCalories(approvedPlan.getTargetCalories());
            }
            if (approvedPlan.getTargetWaterMl() != null) {
                profile.setTargetDailyWaterMl(approvedPlan.getTargetWaterMl());
            }
            patientRepo.save(profile);
        });

        return toResponse(plan);
    }

    @Transactional
    public DietPlanResponse requestChanges(Long planId, Long clinicianUserId, String comments) {
        if (comments == null || comments.isBlank()) {
            throw new BadRequestException("Review comments are mandatory when requesting diet plan changes.");
        }
        DietPlan plan = planRepo.findById(planId)
            .orElseThrow(() -> new ResourceNotFoundException("Diet plan not found with ID: " + planId));

        User clinician = userRepo.findById(clinicianUserId)
            .orElseThrow(() -> new ResourceNotFoundException("Clinician user not found with ID: " + clinicianUserId));

        assertClinicianCanReview(clinician, plan);

        DietPlanStatus fromStatus = plan.getStatus();
        plan.setStatus(DietPlanStatus.CHANGES_REQUESTED);
        plan.setReviewComments(comments.trim());

        if (clinician.getRole() == Role.DOCTOR) {
            plan.setDoctorReviewStatus("CHANGES_REQUESTED");
            plan.setDoctorNotes((plan.getDoctorNotes() != null ? plan.getDoctorNotes() + "\n\n" : "") + "Doctor Revision Request: " + comments.trim());
        } else if (clinician.getRole() == Role.DIETITIAN) {
            plan.setDietitianReviewStatus("CHANGES_REQUESTED");
            plan.setDietitianNotes((plan.getDietitianNotes() != null ? plan.getDietitianNotes() + "\n\n" : "") + "Dietitian Revision Request: " + comments.trim());
        }
        plan = planRepo.save(plan);

        statusHistoryRepo.save(DietPlanStatusHistory.builder()
            .dietPlanId(plan.getId())
            .planVersion(plan.getVersion() != null ? plan.getVersion() : 1)
            .fromStatus(fromStatus)
            .toStatus(DietPlanStatus.CHANGES_REQUESTED)
            .changedByUserId(clinicianUserId)
            .changedByRole(clinician.getRole().name())
            .changedByName(clinician.getFullName())
            .action("CHANGES_REQUESTED")
            .notes(comments.trim())
            .reviewComments(comments.trim())
            .build());

        if (dietPlanReviewRepo != null) {
            dietPlanReviewRepo.save(DietPlanReview.builder()
                .dietPlanId(plan.getId())
                .planVersion(plan.getVersion() != null ? plan.getVersion() : 1)
                .patientUserId(plan.getPatientUserId())
                .reviewerUserId(clinicianUserId)
                .reviewerRole(clinician.getRole().name())
                .reviewerName(clinician.getFullName())
                .reviewStatus("CHANGES_REQUESTED")
                .comments(comments.trim())
                .build());
        }

        try {
            notifService.send(plan.getPatientUserId(), NotificationType.DIET_PLAN_UPDATED,
                "Diet Plan Revision Requested",
                clinician.getRole() + " " + clinician.getFullName() + " requested revisions for your diet plan: " + comments.trim());
        } catch (Exception ignored) {}

        return toResponse(plan);
    }

    @Transactional
    public DietPlanResponse rejectPlan(Long planId, Long clinicianUserId, String notes) {
        if (notes == null || notes.isBlank()) {
            throw new BadRequestException("A mandatory rejection reason is required to reject a diet plan.");
        }
        DietPlan plan = planRepo.findById(planId)
            .orElseThrow(() -> new ResourceNotFoundException("Diet plan not found with ID: " + planId));

        User clinician = userRepo.findById(clinicianUserId)
            .orElseThrow(() -> new ResourceNotFoundException("Clinician user not found with ID: " + clinicianUserId));

        assertClinicianCanReview(clinician, plan);
        if (plan.getDietitianUserId() == null && clinician.getRole() == Role.DIETITIAN) {
            plan.setDietitianUserId(clinicianUserId);
        }

        DietPlanStatus fromStatus = plan.getStatus();
        plan.setStatus(DietPlanStatus.REJECTED);
        plan.setReviewComments(notes.trim());

        if (clinician.getRole() == Role.DOCTOR) {
            plan.setDoctorReviewStatus("REJECTED");
            plan.setDoctorNotes((plan.getDoctorNotes() != null ? plan.getDoctorNotes() + "\n\n" : "") + "Doctor Rejection: " + notes.trim());
        } else if (clinician.getRole() == Role.DIETITIAN) {
            plan.setDietitianReviewStatus("REJECTED");
            plan.setDietitianNotes((plan.getDietitianNotes() != null ? plan.getDietitianNotes() + "\n\n" : "") + "Dietitian Rejection: " + notes.trim());
        }
        plan = planRepo.save(plan);

        statusHistoryRepo.save(DietPlanStatusHistory.builder()
            .dietPlanId(plan.getId())
            .planVersion(plan.getVersion() != null ? plan.getVersion() : 1)
            .fromStatus(fromStatus)
            .toStatus(DietPlanStatus.REJECTED)
            .changedByUserId(clinicianUserId)
            .changedByRole(clinician.getRole().name())
            .changedByName(clinician.getFullName())
            .action("REJECTED")
            .notes(notes.trim())
            .reviewComments(notes.trim())
            .build());

        if (dietPlanReviewRepo != null) {
            dietPlanReviewRepo.save(DietPlanReview.builder()
                .dietPlanId(plan.getId())
                .planVersion(plan.getVersion() != null ? plan.getVersion() : 1)
                .patientUserId(plan.getPatientUserId())
                .reviewerUserId(clinicianUserId)
                .reviewerRole(clinician.getRole().name())
                .reviewerName(clinician.getFullName())
                .reviewStatus("REJECTED")
                .comments(notes.trim())
                .build());
        }

        try {
            notifService.send(plan.getPatientUserId(), NotificationType.DIET_PLAN_UPDATED,
                "Diet Plan Declined",
                clinician.getRole() + " " + clinician.getFullName() + " declined the recommended diet plan: " + notes.trim());
        } catch (Exception ignored) {}

        return toResponse(plan);
    }

    @Transactional
    public DietPlanResponse markUnderReview(Long planId, Long clinicianUserId) {
        DietPlan plan = planRepo.findById(planId)
            .orElseThrow(() -> new ResourceNotFoundException("Diet plan not found with ID: " + planId));

        User clinician = userRepo.findById(clinicianUserId)
            .orElseThrow(() -> new ResourceNotFoundException("Clinician user not found with ID: " + clinicianUserId));

        assertClinicianCanReview(clinician, plan);

        if (plan.getStatus() == DietPlanStatus.PENDING_REVIEW || plan.getStatus() == DietPlanStatus.SUBMITTED || plan.getStatus() == DietPlanStatus.CHANGES_REQUESTED) {
            DietPlanStatus fromStatus = plan.getStatus();
            plan.setStatus(DietPlanStatus.UNDER_REVIEW);
            if (clinician.getRole() == Role.DOCTOR) {
                plan.setDoctorReviewStatus("UNDER_REVIEW");
            } else if (clinician.getRole() == Role.DIETITIAN) {
                plan.setDietitianReviewStatus("UNDER_REVIEW");
            }
            plan = planRepo.save(plan);

            statusHistoryRepo.save(DietPlanStatusHistory.builder()
                .dietPlanId(plan.getId())
                .planVersion(plan.getVersion() != null ? plan.getVersion() : 1)
                .fromStatus(fromStatus)
                .toStatus(DietPlanStatus.UNDER_REVIEW)
                .changedByUserId(clinicianUserId)
                .changedByRole(clinician.getRole().name())
                .changedByName(clinician.getFullName())
                .action("UNDER_REVIEW")
                .notes("Review started by " + clinician.getRole() + " " + clinician.getFullName())
                .build());

            if (dietPlanReviewRepo != null) {
                dietPlanReviewRepo.save(DietPlanReview.builder()
                    .dietPlanId(plan.getId())
                    .planVersion(plan.getVersion() != null ? plan.getVersion() : 1)
                    .patientUserId(plan.getPatientUserId())
                    .reviewerUserId(clinicianUserId)
                    .reviewerRole(clinician.getRole().name())
                    .reviewerName(clinician.getFullName())
                    .reviewStatus("UNDER_REVIEW")
                    .comments("Under review by " + clinician.getFullName())
                    .build());
            }
        }
        return toResponse(plan);
    }

    @Transactional
    public DietPlanResponse addClinicalNote(Long planId, Long clinicianUserId, String notes) {
        if (notes == null || notes.isBlank()) {
            throw new BadRequestException("Clinical observation notes cannot be empty.");
        }
        DietPlan plan = planRepo.findById(planId)
            .orElseThrow(() -> new ResourceNotFoundException("Diet plan not found with ID: " + planId));

        User clinician = userRepo.findById(clinicianUserId)
            .orElseThrow(() -> new ResourceNotFoundException("Clinician user not found with ID: " + clinicianUserId));

        assertClinicianCanReview(clinician, plan);

        if (clinician.getRole() == Role.DOCTOR) {
            plan.setDoctorNotes((plan.getDoctorNotes() != null ? plan.getDoctorNotes() + "\n\n" : "") + notes.trim());
        } else if (clinician.getRole() == Role.DIETITIAN) {
            plan.setDietitianNotes((plan.getDietitianNotes() != null ? plan.getDietitianNotes() + "\n\n" : "") + notes.trim());
        }
        plan = planRepo.save(plan);

        if (dietPlanReviewRepo != null) {
            dietPlanReviewRepo.save(DietPlanReview.builder()
                .dietPlanId(plan.getId())
                .planVersion(plan.getVersion() != null ? plan.getVersion() : 1)
                .patientUserId(plan.getPatientUserId())
                .reviewerUserId(clinicianUserId)
                .reviewerRole(clinician.getRole().name())
                .reviewerName(clinician.getFullName())
                .reviewStatus("NOTE_ADDED")
                .comments(notes.trim())
                .build());
        }

        return toResponse(plan);
    }

    @Transactional
    public DietPlanResponse resubmitPlan(Long planId, Long requesterUserId, String notes) {
        DietPlan plan = planRepo.findById(planId)
            .orElseThrow(() -> new ResourceNotFoundException("Diet plan not found with ID: " + planId));

        User user = userRepo.findById(requesterUserId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + requesterUserId));

        DietPlanStatus fromStatus = plan.getStatus();
        assertPlanModificationAccess(plan, requesterUserId);
        if (fromStatus == DietPlanStatus.APPROVED) {
            throw new BadRequestException("Approved plan is already active. Create a new plan version to request modifications.");
        }
        plan.setStatus(DietPlanStatus.PENDING_REVIEW);
        plan.setReviewComments(notes != null ? notes.trim() : "Plan resubmitted for clinical review.");
        plan = planRepo.save(plan);

        statusHistoryRepo.save(DietPlanStatusHistory.builder()
            .dietPlanId(plan.getId())
            .planVersion(plan.getVersion() != null ? plan.getVersion() : 1)
            .fromStatus(fromStatus)
            .toStatus(DietPlanStatus.PENDING_REVIEW)
            .changedByUserId(requesterUserId)
            .changedByRole(user.getRole().name())
            .changedByName(user.getFullName())
            .action("RESUBMITTED")
            .notes(notes != null ? notes.trim() : "Resubmitted for clinical review")
            .build());

        if (dietPlanReviewRepo != null) {
            dietPlanReviewRepo.save(DietPlanReview.builder()
                .dietPlanId(plan.getId())
                .planVersion(plan.getVersion() != null ? plan.getVersion() : 1)
                .patientUserId(plan.getPatientUserId())
                .reviewerUserId(requesterUserId)
                .reviewerRole(user.getRole().name())
                .reviewerName(user.getFullName())
                .reviewStatus("RESUBMITTED")
                .comments(notes != null ? notes.trim() : "Plan resubmitted for clinical review")
                .build());
        }

        String resubMsg = "Diet plan Version " + (plan.getVersion() != null ? plan.getVersion() : 1) + " was resubmitted for clinical review.";
        if (plan.getDietitianUserId() != null) {
            try { notifService.send(plan.getDietitianUserId(), NotificationType.DIET_PLAN_UPDATED, "Diet Plan Resubmitted", resubMsg); } catch (Exception ignored) {}
        }
        if (plan.getDoctorUserId() != null) {
            try { notifService.send(plan.getDoctorUserId(), NotificationType.DIET_PLAN_UPDATED, "Diet Plan Resubmitted", resubMsg); } catch (Exception ignored) {}
        }

        return toResponse(plan);
    }

    @Transactional
    public DietPlan createPlanVersion(DietPlan basePlan, Long creatorUserId, String changeSummary) {
        User creator = userRepo.findById(creatorUserId).orElse(null);
        int newVersionNumber = (basePlan.getVersion() != null ? basePlan.getVersion() : 1) + 1;

        DietPlan newPlan = DietPlan.builder()
            .patientUserId(basePlan.getPatientUserId())
            .dietitianUserId(basePlan.getDietitianUserId())
            .doctorUserId(basePlan.getDoctorUserId())
            .title(basePlan.getTitle())
            .description(basePlan.getDescription())
            .startDate(basePlan.getStartDate())
            .endDate(basePlan.getEndDate())
            .status(DietPlanStatus.PENDING_REVIEW)
            .targetCalories(basePlan.getTargetCalories())
            .targetProteinG(basePlan.getTargetProteinG())
            .targetCarbsG(basePlan.getTargetCarbsG())
            .targetFatG(basePlan.getTargetFatG())
            .targetFiberG(basePlan.getTargetFiberG())
            .targetWaterMl(basePlan.getTargetWaterMl())
            .notes(basePlan.getNotes())
            .generationModel(basePlan.getGenerationModel())
            .generationProvider(basePlan.getGenerationProvider())
            .generationSource(basePlan.getGenerationSource() != null ? basePlan.getGenerationSource() : GenerationSource.RULE_BASED)
            .validationReport(basePlan.getValidationReport())
            .version(newVersionNumber)
            .parentPlanId(basePlan.getId())
            .batchStatus("COMPLETED")
            .reviewComments("Created as Version " + newVersionNumber + ": " + (changeSummary != null ? changeSummary : "Revised plan"))
            .build();
        newPlan = planRepo.save(newPlan);

        // Copy all meals and meal items to new version
        List<DietPlanMeal> baseMeals = mealRepo.findByDietPlanIdOrderBySortOrder(basePlan.getId());
        for (DietPlanMeal bm : baseMeals) {
            DietPlanMeal newMeal = DietPlanMeal.builder()
                .dietPlan(newPlan)
                .planDate(bm.getPlanDate())
                .dayOfWeek(bm.getDayOfWeek())
                .mealType(bm.getMealType())
                .mealName(bm.getMealName())
                .scheduledTime(bm.getScheduledTime())
                .cookingInstructions(bm.getCookingInstructions())
                .notes(bm.getNotes())
                .trackingStatus("PENDING")
                .eaten(false)
                .sortOrder(bm.getSortOrder())
                .build();
            newMeal = mealRepo.save(newMeal);

            List<MealItem> baseItems = itemRepo.findByDietPlanMealId(bm.getId());
            for (MealItem bi : baseItems) {
                MealItem newItem = MealItem.builder()
                    .dietPlanMeal(newMeal)
                    .foodItemId(bi.getFoodItemId())
                    .foodName(bi.getFoodName())
                    .quantityG(bi.getQuantityG())
                    .servingDescription(bi.getServingDescription())
                    .calories(bi.getCalories())
                    .proteinG(bi.getProteinG())
                    .carbsG(bi.getCarbsG())
                    .fatG(bi.getFatG())
                    .fiberG(bi.getFiberG())
                    .sodiumMg(bi.getSodiumMg())
                    .notes(bi.getNotes())
                    .ingredientsJson(bi.getIngredientsJson())
                    .unmatchedIngredient(bi.isUnmatchedIngredient())
                    .build();
                itemRepo.save(newItem);
            }
        }

        statusHistoryRepo.save(DietPlanStatusHistory.builder()
            .dietPlanId(newPlan.getId())
            .planVersion(newVersionNumber)
            .fromStatus(null)
            .toStatus(DietPlanStatus.PENDING_REVIEW)
            .changedByUserId(creatorUserId)
            .changedByRole(creator != null ? creator.getRole().name() : "SYSTEM")
            .changedByName(creator != null ? creator.getFullName() : "System")
            .action("NEW_VERSION_CREATED")
            .notes("Created Version " + newVersionNumber + " from Version " + (basePlan.getVersion() != null ? basePlan.getVersion() : 1))
            .build());

        if (dietPlanReviewRepo != null) {
            dietPlanReviewRepo.save(DietPlanReview.builder()
                .dietPlanId(newPlan.getId())
                .planVersion(newVersionNumber)
                .patientUserId(newPlan.getPatientUserId())
                .reviewerUserId(creatorUserId)
                .reviewerRole(creator != null ? creator.getRole().name() : "SYSTEM")
                .reviewerName(creator != null ? creator.getFullName() : "System")
                .reviewStatus("PENDING_REVIEW")
                .comments("New plan version " + newVersionNumber + " created for review.")
                .build());
        }

        return newPlan;
    }

    @Transactional
    public DietPlanMealResponse updateMealIngredients(Long planId, Long mealId, Long clinicianUserId, MealIngredientUpdateRequest req) {
        DietPlan plan = planRepo.findById(planId)
            .orElseThrow(() -> new ResourceNotFoundException("Diet plan not found with ID: " + planId));

        User clinician = userRepo.findById(clinicianUserId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + clinicianUserId));

        assertClinicianCanReview(clinician, plan);

        DietPlan targetPlan = plan;
        DietPlanMeal targetMeal;
        if (plan.getStatus() == DietPlanStatus.APPROVED) {
            // Versioning: modify via a new pending version so active plan is preserved
            targetPlan = createPlanVersion(plan, clinicianUserId, "Modified meal " + (req.getMealName() != null ? req.getMealName() : ""));
            DietPlanMeal originalMeal = mealRepo.findById(mealId)
                .orElseThrow(() -> new ResourceNotFoundException("Meal not found with ID: " + mealId));
            targetMeal = mealRepo.findByDietPlanIdAndPlanDateOrderBySortOrder(targetPlan.getId(), originalMeal.getPlanDate())
                .stream()
                .filter(m -> Objects.equals(m.getMealType(), originalMeal.getMealType()))
                .findFirst()
                .orElseThrow(() -> new BadRequestException("Target meal slot not found in newly created pending version."));
        } else {
            targetMeal = mealRepo.findById(mealId)
                .orElseThrow(() -> new ResourceNotFoundException("Meal not found with ID: " + mealId));
            if (!targetMeal.getDietPlan().getId().equals(plan.getId())) {
                throw new BadRequestException("Meal does not belong to this diet plan.");
            }
        }

        if (req.getMealName() != null && !req.getMealName().isBlank()) {
            targetMeal.setMealName(cleanMealName(req.getMealName()));
        }
        if (req.getScheduledTime() != null) {
            targetMeal.setScheduledTime(req.getScheduledTime());
        }
        if (req.getCookingInstructions() != null) {
            targetMeal.setCookingInstructions(req.getCookingInstructions());
        }
        if (req.getNotes() != null) {
            targetMeal.setNotes(req.getNotes());
        }
        targetMeal = mealRepo.save(targetMeal);

        if (req.getItems() != null) {
            itemRepo.findByDietPlanMealId(targetMeal.getId()).forEach(itemRepo::delete);

            for (MealItemRequest ir : req.getItems()) {
                double qty = ir.getQuantityG() != null && ir.getQuantityG() > 0 ? ir.getQuantityG() : 100.0;
                var nutrientProfile = foodCompositionService != null && ir.getFoodName() != null
                    ? foodCompositionService.resolveNutrients(ir.getFoodName(), qty)
                    : null;

                boolean useResolved = nutrientProfile != null && !nutrientProfile.isUnmatched() && nutrientProfile.getCalories() != null;
                boolean unmatched = nutrientProfile == null ? ir.getCalories() == null : (!useResolved);

                String ingredientsJson = null;
                if (ir.getIngredients() != null && !ir.getIngredients().isEmpty()) {
                    try {
                        ingredientsJson = objectMapper.writeValueAsString(ir.getIngredients());
                    } catch (Exception e) {
                        log.warn("Failed to serialize edited ingredients to JSON: {}", e.getMessage());
                    }
                }

                MealItem item = MealItem.builder()
                    .dietPlanMeal(targetMeal)
                    .foodItemId(useResolved ? nutrientProfile.getFoodItemId() : ir.getFoodItemId())
                    .foodName(useResolved ? nutrientProfile.getFoodName() : ir.getFoodName())
                    .quantityG(qty)
                    .servingDescription(ir.getServingDescription() != null ? ir.getServingDescription() : "1 portion")
                    .calories(useResolved ? nutrientProfile.getCalories() : ir.getCalories())
                    .proteinG(useResolved ? nutrientProfile.getProteinG() : ir.getProteinG())
                    .carbsG(useResolved ? nutrientProfile.getCarbsG() : ir.getCarbsG())
                    .fatG(useResolved ? nutrientProfile.getFatG() : ir.getFatG())
                    .fiberG(useResolved ? nutrientProfile.getFiberG() : ir.getFiberG())
                    .sodiumMg(useResolved ? nutrientProfile.getSodiumMg() : ir.getSodiumMg())
                    .unmatchedIngredient(unmatched)
                    .ingredientsJson(ingredientsJson)
                    .notes(ir.getNotes())
                    .build();
                itemRepo.save(item);
            }
        }

        recalculatePlanTotals(targetPlan);

        if (dietPlanReviewRepo != null) {
            dietPlanReviewRepo.save(DietPlanReview.builder()
                .dietPlanId(targetPlan.getId())
                .planVersion(targetPlan.getVersion() != null ? targetPlan.getVersion() : 1)
                .patientUserId(targetPlan.getPatientUserId())
                .reviewerUserId(clinicianUserId)
                .reviewerRole(clinician.getRole().name())
                .reviewerName(clinician.getFullName())
                .reviewStatus("MODIFIED")
                .comments("Modified meal '" + targetMeal.getMealName() + "' (" + targetMeal.getMealType() + ") and recalculated nutritional values.")
                .build());
        }

        return toMealResponse(targetMeal);
    }

    private void recalculatePlanTotals(DietPlan plan) {
        List<DietPlanMeal> meals = mealRepo.findByDietPlanIdOrderBySortOrder(plan.getId());
        List<Long> mealIds = meals.stream().map(DietPlanMeal::getId).filter(Objects::nonNull).toList();
        Map<Long, List<MealItem>> itemsByMealId = mealIds.isEmpty()
            ? Collections.emptyMap()
            : itemRepo.findByDietPlanMealIdIn(mealIds).stream()
                .collect(Collectors.groupingBy(it -> it.getDietPlanMeal().getId()));

        double totalCal = 0;
        double totalProt = 0;
        double totalCarb = 0;
        double totalFat = 0;
        double totalFib = 0;

        Set<LocalDate> dates = new HashSet<>();
        for (DietPlanMeal m : meals) {
            if (m.getPlanDate() != null) dates.add(m.getPlanDate());
            List<MealItem> items = itemsByMealId.getOrDefault(m.getId(), Collections.emptyList());
            for (MealItem it : items) {
                totalCal += (it.getCalories() != null ? it.getCalories() : 0);
                totalProt += (it.getProteinG() != null ? it.getProteinG() : 0);
                totalCarb += (it.getCarbsG() != null ? it.getCarbsG() : 0);
                totalFat += (it.getFatG() != null ? it.getFatG() : 0);
                totalFib += (it.getFiberG() != null ? it.getFiberG() : 0);
            }
        }

        int dayCount = dates.isEmpty() ? 1 : dates.size();
        plan.setTargetCalories(Math.round(totalCal / dayCount * 10.0) / 10.0);
        plan.setTargetProteinG(Math.round(totalProt / dayCount * 10.0) / 10.0);
        plan.setTargetCarbsG(Math.round(totalCarb / dayCount * 10.0) / 10.0);
        plan.setTargetFatG(Math.round(totalFat / dayCount * 10.0) / 10.0);
        plan.setTargetFiberG(Math.round(totalFib / dayCount * 10.0) / 10.0);
        planRepo.save(plan);
    }

    public List<DietPlanResponse> getPendingPlansForDoctor(Long doctorUserId) {
        List<Long> patientIds = Collections.emptyList();
        if (doctorPatientRepo != null) {
            patientIds = doctorPatientRepo.findByDoctorUserIdAndActiveTrue(doctorUserId)
                .stream().map(com.nutrisphere.assignment.DoctorPatient::getPatientUserId)
                .collect(Collectors.toList());
        }
        if (patientIds.isEmpty()) {
            return Collections.emptyList();
        }
        List<DietPlanStatus> pendingStatuses = List.of(
            DietPlanStatus.PENDING_REVIEW,
            DietPlanStatus.UNDER_REVIEW,
            DietPlanStatus.CHANGES_REQUESTED,
            DietPlanStatus.SUBMITTED
        );
        return planRepo.findByPatientUserIdInAndStatusInOrderByCreatedAtDesc(patientIds, pendingStatuses)
            .stream().map(this::toResponse).collect(Collectors.toList());
    }

    public List<PlanVersionSummaryResponse> getPlanVersions(Long patientUserId) {
        return planRepo.findByPatientUserIdOrderByVersionDesc(patientUserId)
            .stream().map(p -> PlanVersionSummaryResponse.builder()
                .id(p.getId())
                .version(p.getVersion() != null ? p.getVersion() : 1)
                .status(p.getStatus())
                .title(p.getTitle())
                .approvedAt(p.getApprovedAt())
                .approvedBy(p.getApprovedBy())
                .approvedByName(p.getApprovedByName())
                .approvedByRole(p.getApprovedByRole())
                .reviewComments(p.getReviewComments())
                .createdAt(p.getCreatedAt())
                .build()
            ).collect(Collectors.toList());
    }

    public List<ClinicalReviewResponse> getPlanReviews(Long planId) {
        if (dietPlanReviewRepo == null) return Collections.emptyList();
        return dietPlanReviewRepo.findByDietPlanIdOrderByCreatedAtDesc(planId)
            .stream().map(rev -> ClinicalReviewResponse.builder()
                .id(rev.getId())
                .dietPlanId(rev.getDietPlanId())
                .planVersion(rev.getPlanVersion())
                .reviewerUserId(rev.getReviewerUserId())
                .reviewerRole(rev.getReviewerRole())
                .reviewerName(rev.getReviewerName())
                .reviewStatus(rev.getReviewStatus())
                .comments(rev.getComments())
                .createdAt(rev.getCreatedAt())
                .build()
            ).collect(Collectors.toList());
    }

    @Transactional
    public DietPlanResponse createPlan(Long dietitianUserId, DietPlanRequest req) {
        DietPlanStatus initialStatus = "DRAFT".equalsIgnoreCase(req.getStatus())
            ? DietPlanStatus.DRAFT : DietPlanStatus.SUBMITTED;

        DietPlan plan = DietPlan.builder()
            .patientUserId(req.getPatientUserId())
            .dietitianUserId(dietitianUserId)
            .title(req.getTitle() != null && !req.getTitle().isBlank() ? req.getTitle() : "Personalized Clinical Diet Plan")
            .description(req.getDescription())
            .startDate(req.getStartDate() != null ? req.getStartDate() : LocalDate.now())
            .endDate(req.getEndDate() != null ? req.getEndDate() : LocalDate.now().plusDays(30))
            .targetCalories(req.getTargetCalories() != null ? req.getTargetCalories() : 2000.0)
            .targetProteinG(req.getTargetProteinG() != null ? req.getTargetProteinG() : 120.0)
            .targetCarbsG(req.getTargetCarbsG() != null ? req.getTargetCarbsG() : 200.0)
            .targetFatG(req.getTargetFatG() != null ? req.getTargetFatG() : 65.0)
            .targetFiberG(req.getTargetFiberG() != null ? req.getTargetFiberG() : 28.0)
            .targetWaterMl(req.getTargetWaterMl() != null ? req.getTargetWaterMl() : 2500.0)
            .notes(req.getNotes())
            .status(initialStatus)
            .version(1)
            .batchStatus("COMPLETED")
            .approvedAt(null)
            .approvedBy(null)
            .build();
        plan = planRepo.save(plan);

        if (req.getMeals() != null && !req.getMeals().isEmpty()) {
            int order = 1;
            for (DietPlanRequest.MealItemDto m : req.getMeals()) {
                String mealTitle = m.getMealName() != null && !m.getMealName().isBlank()
                    ? m.getMealName()
                    : (m.getDescription() != null && !m.getDescription().isBlank() ? m.getDescription() : m.getMealType());
                DietPlanMeal meal = DietPlanMeal.builder()
                    .dietPlan(plan)
                    .mealType(m.getMealType() != null ? m.getMealType() : "MEAL")
                    .mealName(mealTitle)
                    .scheduledTime(m.getTime())
                    .sortOrder(order++)
                    .notes(m.getDescription())
                    .dayOfWeek(m.getDayOfWeek() != null ? m.getDayOfWeek() : "DAILY")
                    .build();
                meal = mealRepo.save(meal);

                MealItem item = MealItem.builder()
                    .dietPlanMeal(meal)
                    .foodName(m.getDescription() != null && !m.getDescription().isBlank() ? m.getDescription() : m.getMealType() + " nutrition portion")
                    .calories(m.getTargetCalories() != null ? m.getTargetCalories() : 400.0)
                    .quantityG(150.0)
                    .servingDescription("1 serving")
                    .build();
                itemRepo.save(item);
            }
        }

        statusHistoryRepo.save(DietPlanStatusHistory.builder()
            .dietPlanId(plan.getId())
            .fromStatus(null)
            .toStatus(initialStatus)
            .changedByUserId(dietitianUserId != null ? dietitianUserId : req.getPatientUserId())
            .notes("Plan created manually in " + initialStatus + " status")
            .build());

        return toResponse(plan);
    }

    @Transactional
    public DietPlanResponse updatePlan(Long planId, Long userId, DietPlanRequest req) {
        DietPlan plan = planRepo.findById(planId)
            .orElseThrow(() -> new ResourceNotFoundException("DietPlan", planId));
        assertPlanModificationAccess(plan, userId);
        if (plan.getStatus() == DietPlanStatus.APPROVED) {
            throw new BadRequestException("Approved diet plans are immutable; create a new plan version instead.");
        }
        if (plan.getStatus() == DietPlanStatus.APPROVED) {
            throw new BadRequestException("Approved diet plans are immutable; create a new plan version instead");
        }

        if (req.getTitle() != null && !req.getTitle().isBlank()) plan.setTitle(req.getTitle());
        if (req.getDescription() != null) plan.setDescription(req.getDescription());
        if (req.getStartDate() != null) plan.setStartDate(req.getStartDate());
        if (req.getEndDate() != null) plan.setEndDate(req.getEndDate());
        if (req.getTargetCalories() != null) plan.setTargetCalories(req.getTargetCalories());
        if (req.getTargetProteinG() != null) plan.setTargetProteinG(req.getTargetProteinG());
        if (req.getTargetCarbsG() != null) plan.setTargetCarbsG(req.getTargetCarbsG());
        if (req.getTargetFatG() != null) plan.setTargetFatG(req.getTargetFatG());
        if (req.getTargetFiberG() != null) plan.setTargetFiberG(req.getTargetFiberG());
        if (req.getTargetWaterMl() != null) plan.setTargetWaterMl(req.getTargetWaterMl());
        if (req.getNotes() != null) plan.setNotes(req.getNotes());
        plan.setVersion(plan.getVersion() != null ? plan.getVersion() + 1 : 2);
        return toResponse(planRepo.save(plan));
    }

    public DietPlanResponse getPlanById(Long id) {
        return toResponse(planRepo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Diet plan not found with ID: " + id)));
    }

    public List<DietPlanResponse> getPlansForPatient(Long patientUserId) {
        return planRepo.findByPatientUserIdOrderByCreatedAtDesc(patientUserId)
            .stream().map(this::toResponse).collect(Collectors.toList());
    }

    public List<DietPlanResponse> getApprovedPlanForPatient(Long patientUserId) {
        return planRepo.findByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.APPROVED)
            .stream().map(this::toResponse).collect(Collectors.toList());
    }

    private DietPlan resolveDisplayPlanEntity(Long patientUserId, boolean strictApprovedOnly) {
        Optional<DietPlan> approved = planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.APPROVED);
        if (strictApprovedOnly) {
            return approved.orElse(null);
        }
        List<DietPlan> pendingCandidates = planRepo.findByPatientUserIdAndStatusInOrderByCreatedAtDesc(
            patientUserId,
            List.of(DietPlanStatus.PENDING_REVIEW, DietPlanStatus.UNDER_REVIEW, DietPlanStatus.CHANGES_REQUESTED, DietPlanStatus.SUBMITTED));
        DietPlan newestPending = pendingCandidates.isEmpty() ? null : pendingCandidates.get(0);
        if (approved.isPresent()) {
            DietPlan app = approved.get();
            boolean approvedExpired = app.getEndDate() != null && app.getEndDate().isBefore(LocalDate.now());
            if (approvedExpired && newestPending != null) {
                return newestPending;
            }
            if (newestPending != null && app.getCreatedAt() != null && newestPending.getCreatedAt() != null
                    && newestPending.getCreatedAt().isAfter(app.getCreatedAt())) {
                return newestPending;
            }
            return app;
        }
        return newestPending;
    }

    public DietPlanResponse getActiveOrLatestPlanForPatient(Long patientUserId) {
        DietPlan resolved = resolveDisplayPlanEntity(patientUserId, false);
        return resolved != null ? toResponse(resolved) : null;
    }

    public List<DietPlanResponse> getPendingPlansForDietitian(Long dietitianUserId) {
        List<Long> patientIds = Collections.emptyList();
        if (dietitianPatientRepo != null) {
            patientIds = dietitianPatientRepo.findByDietitianUserIdAndActiveTrue(dietitianUserId)
                .stream().map(com.nutrisphere.assignment.DietitianPatient::getPatientUserId)
                .collect(Collectors.toList());
        }
        List<DietPlanStatus> pendingStatuses = List.of(
            DietPlanStatus.PENDING_REVIEW,
            DietPlanStatus.UNDER_REVIEW,
            DietPlanStatus.CHANGES_REQUESTED,
            DietPlanStatus.SUBMITTED
        );
        if (!patientIds.isEmpty()) {
            return planRepo.findByPatientUserIdInAndStatusInOrderByCreatedAtDesc(patientIds, pendingStatuses)
                .stream().map(this::toResponse).collect(Collectors.toList());
        }
        return planRepo.findByDietitianUserIdOrderByCreatedAtDesc(dietitianUserId)
            .stream().filter(p -> pendingStatuses.contains(p.getStatus()))
            .map(this::toResponse).collect(Collectors.toList());
    }

    public List<DietPlanResponse> getPlansForDietitian(Long dietitianUserId) {
        return planRepo.findByDietitianUserIdOrderByCreatedAtDesc(dietitianUserId)
            .stream().map(this::toResponse).collect(Collectors.toList());
    }

    // Backward compatibility for legacy day number regeneration
    @Transactional
    public DietPlanResponse regenerateDayMeals(Long planId, int dayNumber, Long requesterUserId) {
        DietPlan plan = planRepo.findById(planId)
            .orElseThrow(() -> new ResourceNotFoundException("Diet plan not found with ID: " + planId));
        if (requesterUserId != null && !requesterUserId.equals(plan.getDietitianUserId()) && !requesterUserId.equals(plan.getPatientUserId())) {
            User requester = userRepo.findById(requesterUserId).orElse(null);
            boolean isPrivileged = requester != null && (requester.getRole() == Role.DOCTOR || requester.getRole() == Role.ADMIN || requester.getRole() == Role.DIETITIAN);
            if (!isPrivileged) {
                throw new ForbiddenException("Cannot regenerate meals for a plan not assigned to you");
            }
        }
        if (plan.getStatus() == DietPlanStatus.APPROVED) {
            User requester = requesterUserId != null ? userRepo.findById(requesterUserId).orElse(null) : null;
            if (requester == null || (requester.getRole() != Role.DIETITIAN && requester.getRole() != Role.DOCTOR && requester.getRole() != Role.ADMIN)) {
                throw new BadRequestException("Approved diet plans are clinically locked. To update meals, generate a new plan or request clinician revision.");
            }
            assertClinicianCanReview(requester, plan);
            plan = createPlanVersion(plan, requesterUserId, "Regenerated meals for day " + dayNumber);
        }

        String dayKey = "DAY_" + dayNumber;
        List<DietPlanMeal> existingMeals = mealRepo.findByDietPlanIdOrderBySortOrder(plan.getId());
        List<DietPlanMeal> legacyDayMeals = existingMeals.stream()
            .filter(m -> dayKey.equalsIgnoreCase(m.getDayOfWeek()))
            .collect(Collectors.toList());

        LocalDate baseStart = plan.getStartDate() != null ? plan.getStartDate() : LocalDate.now();
        LocalDate targetDate = legacyDayMeals.stream()
            .map(DietPlanMeal::getPlanDate)
            .filter(Objects::nonNull)
            .findFirst()
            .orElse(baseStart.plusDays(Math.max(0, dayNumber - 1)));

        if (!legacyDayMeals.isEmpty()) {
            for (DietPlanMeal m : legacyDayMeals) {
                itemRepo.deleteByDietPlanMealId(m.getId());
                mealRepo.delete(m);
            }
            AIMealGenerationService.PatientMealContext ctx = AIMealGenerationService.PatientMealContext.builder()
                .patientId(plan.getPatientUserId())
                .targetCalories(plan.getTargetCalories() != null && plan.getTargetCalories() > 0 ? plan.getTargetCalories() : 1800.0)
                .targetProteinG(plan.getTargetProteinG() != null && plan.getTargetProteinG() > 0 ? plan.getTargetProteinG() : 60.0)
                .targetCarbsG(plan.getTargetCarbsG() != null && plan.getTargetCarbsG() > 0 ? plan.getTargetCarbsG() : 220.0)
                .targetFatG(plan.getTargetFatG() != null && plan.getTargetFatG() > 0 ? plan.getTargetFatG() : 50.0)
                .targetDates(List.of(targetDate))
                .build();
            var generated = ruleBasedGenerator.generatePlan(ctx, validationProps.getNoRepeatWindowDays());
            saveValidatedMeals(plan, generated, List.of(targetDate), Map.of(targetDate.toString(), "RULE_BASED"));
            return toResponse(plan);
        }

        return regenerateDateForPlan(plan, requesterUserId, targetDate);
    }

    @Transactional
    public DietPlanResponse generateRuleBasedPlan(Long patientUserId, Long requesterUserId, int durationDays) {
        return generatePlan(patientUserId, requesterUserId, durationDays, LocalDate.now(), false);
    }

    @Transactional
    public DietPlanResponse generateRuleBasedPlan(Long patientUserId, Long requesterUserId, int durationDays, LocalDate startDate) {
        return generatePlan(patientUserId, requesterUserId, durationDays, startDate, false);
    }

    @Transactional
    public DietPlanMealResponse addMeal(Long planId, Long userId, DietPlanMealRequest req) {
        DietPlan plan = planRepo.findById(planId)
            .orElseThrow(() -> new ResourceNotFoundException("Diet plan not found with ID: " + planId));
        assertPlanModificationAccess(plan, userId);
        if (plan.getStatus() == DietPlanStatus.APPROVED) {
            throw new BadRequestException("Approved diet plans are immutable; create a new plan version instead.");
        }

        DietPlanMeal meal = DietPlanMeal.builder()
            .dietPlan(plan)
            .mealType(req.getMealType() != null ? req.getMealType() : "LUNCH")
            .mealName(req.getMealName() != null ? req.getMealName() : req.getMealType())
            .scheduledTime(req.getScheduledTime())
            .notes(req.getNotes())
            .planDate(LocalDate.now())
            .sortOrder(req.getSortOrder() != null ? req.getSortOrder() : 1)
            .build();
        return toMealResponse(mealRepo.save(meal));
    }

    @Transactional
    public DietPlanMealResponse updateMeal(Long planId, Long mealId, Long userId, DietPlanMealRequest req) {
        DietPlan plan = planRepo.findById(planId)
            .orElseThrow(() -> new ResourceNotFoundException("Diet plan not found with ID: " + planId));
        DietPlanMeal meal = mealRepo.findById(mealId)
            .orElseThrow(() -> new ResourceNotFoundException("Meal not found with ID: " + mealId));

        if (!meal.getDietPlan().getId().equals(planId)) {
            throw new ForbiddenException("Meal does not belong to the specified plan");
        }

        assertPlanModificationAccess(plan, userId);
        if (plan.getStatus() == DietPlanStatus.APPROVED) {
            throw new BadRequestException("Approved diet plans are immutable; create a new plan version instead.");
        }

        // Allergen Safety Check on meal items
        if (req.getItems() != null && !req.getItems().isEmpty() && allergenSafetyService != null) {
            PatientProfile profile = patientRepo.findByUserId(plan.getPatientUserId()).orElse(null);
            if (profile != null && profile.getAllergies() != null) {
                Set<String> patientAllergens = allergenSafetyService.parsePatientAllergies(profile.getAllergies()).getAllergenIds();
                for (MealItemRequest itemReq : req.getItems()) {
                    if (itemReq.getFoodName() != null && !allergenSafetyService.isDishSafe(itemReq.getFoodName(), "", patientAllergens)) {
                        Set<String> dishAllergens = new LinkedHashSet<>(allergenSafetyService.identifyDishAllergens(itemReq.getFoodName(), ""));
                        dishAllergens.retainAll(patientAllergens);
                        String conflicting = dishAllergens.stream()
                            .map(a -> a.substring(0, 1).toUpperCase(Locale.ROOT) + a.substring(1).toLowerCase(Locale.ROOT))
                            .collect(Collectors.joining(", "));
                        throw new BadRequestException("Safety conflict: Meal item '" + itemReq.getFoodName() + "' contains allergen: " + conflicting);
                    }
                }
            }
        }

        if (req.getMealType() != null) meal.setMealType(req.getMealType());
        if (req.getMealName() != null) meal.setMealName(req.getMealName());
        if (req.getScheduledTime() != null) meal.setScheduledTime(req.getScheduledTime());
        if (req.getNotes() != null) meal.setNotes(req.getNotes());
        return toMealResponse(mealRepo.save(meal));
    }

    @Transactional
    public void deleteMeal(Long planId, Long mealId, Long userId) {
        DietPlan plan = planRepo.findById(planId)
            .orElseThrow(() -> new ResourceNotFoundException("Diet plan not found with ID: " + planId));
        DietPlanMeal meal = mealRepo.findById(mealId)
            .orElseThrow(() -> new ResourceNotFoundException("Meal not found with ID: " + mealId));

        if (!meal.getDietPlan().getId().equals(planId)) {
            throw new ForbiddenException("Meal does not belong to the specified plan");
        }
        if (userId != null && !userId.equals(plan.getDietitianUserId()) && !userId.equals(plan.getPatientUserId())) {
            throw new ForbiddenException("Cannot delete meal from a plan not assigned to you");
        }
        if (plan.getStatus() == DietPlanStatus.APPROVED) {
            throw new BadRequestException("Approved diet plans are immutable; create a new plan version instead.");
        }

        itemRepo.deleteByDietPlanMealId(meal.getId());
        itemRepo.findByDietPlanMealId(meal.getId()).forEach(itemRepo::delete);
        mealRepo.delete(meal);
    }

    @Transactional
    public void deleteMealItem(Long planId, Long mealId, Long itemId, Long userId) {
        DietPlan plan = planRepo.findById(planId)
            .orElseThrow(() -> new ResourceNotFoundException("Diet plan not found with ID: " + planId));
        assertPlanModificationAccess(plan, userId);
        if (plan.getStatus() == DietPlanStatus.APPROVED) {
            throw new BadRequestException("Approved diet plans are immutable; create a new plan version instead.");
        }
        MealItem item = itemRepo.findById(itemId)
            .orElseThrow(() -> new ResourceNotFoundException("Item not found with ID: " + itemId));
        if (!item.getDietPlanMeal().getId().equals(mealId) || !item.getDietPlanMeal().getDietPlan().getId().equals(planId)) {
            throw new ForbiddenException("Meal item does not belong to the specified plan/meal");
        }
        itemRepo.delete(item);
    }

    private String truncateStr(String val, int maxLen) {
        if (val == null) return null;
        return val.length() <= maxLen ? val : val.substring(0, maxLen);
    }

    public DietPlan getPlanEntityById(Long id) {
        return planRepo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Diet plan not found with ID: " + id));
    }

    public DietPlanResponse toResponsePublic(DietPlan p) {
        return toResponse(p);
    }

    private String cleanMealName(String name) {
        if (name == null) return "";
        return name.replaceFirst("^(?i)Day\\s*\\d+\\s*([•\\-–—:.]\\s*)?", "").trim();
    }

    // =========================================================================
    // HELPER MAPPERS
    // =========================================================================

    public DietPlanResponse toResponse(DietPlan p) {
        DietPlanResponse r = new DietPlanResponse();
        r.setId(p.getId());
        r.setPatientUserId(p.getPatientUserId());
        r.setDietitianUserId(p.getDietitianUserId());
        r.setTitle(p.getTitle());
        r.setDescription(p.getDescription());
        r.setStartDate(p.getStartDate());
        r.setEndDate(p.getEndDate());
        r.setStatus(p.getStatus());
        r.setTargetCalories(p.getTargetCalories());
        r.setTargetProteinG(p.getTargetProteinG());
        r.setTargetCarbsG(p.getTargetCarbsG());
        r.setTargetFatG(p.getTargetFatG());
        r.setTargetFiberG(p.getTargetFiberG());
        r.setTargetWaterMl(p.getTargetWaterMl());
        r.setNotes(p.getNotes());
        r.setGenerationModel(p.getGenerationModel());
        r.setGenerationProvider(p.getGenerationProvider());
        r.setGenerationSource(p.getGenerationSource() != null ? p.getGenerationSource() : GenerationSource.RULE_BASED);
        if (p.getValidationReport() != null && !p.getValidationReport().isBlank()) {
            try {
                r.setValidationReport(objectMapper.readValue(p.getValidationReport(), PlanValidationReport.class));
            } catch (Exception e) {
                log.warn("Unable to parse validationReport JSON for plan {}: {}", p.getId(), e.getMessage());
            }
        }
        r.setVersion(p.getVersion());
        r.setBatchStatus(p.getBatchStatus());
        r.setDaysGenerated(p.getDaysGenerated() != null ? p.getDaysGenerated() : 0);
        r.setTotalDays(p.getTotalDays() != null ? p.getTotalDays() : 30);
        r.setCurrentBatch(p.getCurrentBatch() != null ? p.getCurrentBatch() : 0);
        r.setLastGenerationError(p.getLastGenerationError());
        r.setGenerationMode(p.getGenerationMode());
        r.setAssessmentId(p.getAssessmentId());
        r.setFailedDates(p.getFailedDates());
        r.setApprovedAt(p.getApprovedAt());
        r.setApprovedBy(p.getApprovedBy());
        r.setApprovedByRole(p.getApprovedByRole());
        r.setApprovedByName(p.getApprovedByName());
        r.setReviewComments(p.getReviewComments());
        r.setDoctorUserId(p.getDoctorUserId());
        r.setDoctorReviewStatus(p.getDoctorReviewStatus());
        r.setDoctorNotes(p.getDoctorNotes());
        r.setDietitianReviewStatus(p.getDietitianReviewStatus());
        r.setDietitianNotes(p.getDietitianNotes());
        r.setParentPlanId(p.getParentPlanId());
        r.setCreatedAt(p.getCreatedAt());

        if (p.getApprovedByName() == null && p.getApprovedBy() != null) {
            userRepo.findById(p.getApprovedBy()).ifPresent(u -> r.setApprovedByName(u.getFullName()));
        }
        if (p.getDoctorUserId() != null) {
            userRepo.findById(p.getDoctorUserId()).ifPresent(u -> r.setDoctorName(u.getFullName()));
        }

        if (p.getStatus() == DietPlanStatus.APPROVED) {
            String roleStr = p.getApprovedByRole() != null ? (p.getApprovedByRole().equalsIgnoreCase("DOCTOR") ? "Doctor" : "Dietitian") : "Clinician";
            r.setReviewStatusMessage("Approved by " + roleStr + (r.getApprovedByName() != null ? " (" + r.getApprovedByName() + ")" : ""));
        } else if (p.getStatus() == DietPlanStatus.PENDING_REVIEW || p.getStatus() == DietPlanStatus.SUBMITTED) {
            r.setReviewStatusMessage("Pending Clinical Review");
        } else if (p.getStatus() == DietPlanStatus.UNDER_REVIEW) {
            r.setReviewStatusMessage("Under Clinical Review");
        } else if (p.getStatus() == DietPlanStatus.CHANGES_REQUESTED) {
            r.setReviewStatusMessage("Changes Requested by Clinician");
        } else if (p.getStatus() == DietPlanStatus.REJECTED) {
            r.setReviewStatusMessage("Rejected - Clinical Revisions Required");
        } else if (p.getStatus() == DietPlanStatus.DRAFT) {
            r.setReviewStatusMessage("Draft");
        } else {
            r.setReviewStatusMessage(p.getStatus() != null ? p.getStatus().name() : "Unknown");
        }

        if (dietPlanReviewRepo != null) {
            List<ClinicalReviewResponse> reviewList = dietPlanReviewRepo.findByDietPlanIdOrderByCreatedAtDesc(p.getId())
                .stream().map(rev -> ClinicalReviewResponse.builder()
                    .id(rev.getId())
                    .dietPlanId(rev.getDietPlanId())
                    .planVersion(rev.getPlanVersion())
                    .reviewerUserId(rev.getReviewerUserId())
                    .reviewerRole(rev.getReviewerRole())
                    .reviewerName(rev.getReviewerName())
                    .reviewStatus(rev.getReviewStatus())
                    .comments(rev.getComments())
                    .createdAt(rev.getCreatedAt())
                    .build()
                ).collect(Collectors.toList());
            r.setReviews(reviewList);
        }

        r.setAvailableVersions(getPlanVersions(p.getPatientUserId()));

        userRepo.findById(p.getPatientUserId()).ifPresent(u -> r.setPatientName(u.getFullName()));
        if (p.getDietitianUserId() != null) {
            userRepo.findById(p.getDietitianUserId()).ifPresent(u -> r.setDietitianName(u.getFullName()));
        } else {
            r.setDietitianName("Unassigned (Awaiting Dietitian)");
        }

        List<DietPlanMeal> meals = mealRepo.findByDietPlanIdOrderBySortOrder(p.getId());
        if (meals == null || meals.isEmpty()) {
            meals = mealRepo.findByDietPlanIdOrderByPlanDateAscSortOrderAsc(p.getId());
        }
        r.setMeals(toMealResponseList(meals));
        return r;
    }

    private List<DietPlanMealResponse> toMealResponseList(List<DietPlanMeal> meals) {
        if (meals == null || meals.isEmpty()) {
            return Collections.emptyList();
        }
        if (meals.size() == 1) {
            return List.of(toMealResponse(meals.get(0)));
        }
        List<Long> mealIds = meals.stream().map(DietPlanMeal::getId).filter(Objects::nonNull).toList();
        Map<Long, List<MealItem>> itemsByMealId = mealIds.isEmpty()
            ? Collections.emptyMap()
            : itemRepo.findByDietPlanMealIdIn(mealIds).stream()
                .collect(Collectors.groupingBy(it -> it.getDietPlanMeal().getId()));
        return meals.stream()
            .map(m -> toMealResponse(m, itemsByMealId.getOrDefault(m.getId(), Collections.emptyList())))
            .collect(Collectors.toList());
    }

    private DietPlanMealResponse toMealResponse(DietPlanMeal m) {
        List<MealItem> mealItems = m.getId() != null
            ? itemRepo.findByDietPlanMealId(m.getId())
            : Collections.emptyList();
        return toMealResponse(m, mealItems);
    }

    private DietPlanMealResponse toMealResponse(DietPlanMeal m, List<MealItem> mealItems) {
        DietPlanMealResponse r = new DietPlanMealResponse();
        r.setId(m.getId());
        r.setMealType(m.getMealType());
        r.setMealName(m.getMealName());
        r.setScheduledTime(m.getScheduledTime());
        r.setPlanDate(m.getPlanDate());
        r.setDayOfWeek(m.getDayOfWeek());
        r.setCookingInstructions(m.getCookingInstructions());
        r.setTrackingStatus(m.getTrackingStatus());
        r.setEaten(m.isEaten());
        r.setActualFood(m.getActualFood());
        r.setDeviationReason(m.getDeviationReason());
        r.setReviewedByDietitian(m.isReviewedByDietitian());
        r.setNotes(m.getNotes());
        r.setSortOrder(m.getSortOrder());
        r.setEstimatedCalories(m.getEstimatedCalories());
        r.setClinicalSuitabilityExplanation(m.getClinicalSuitabilityExplanation());

        var items = (mealItems != null ? mealItems : Collections.<MealItem>emptyList()).stream().map(i -> {
            MealItemResponse ir = new MealItemResponse();
            ir.setId(i.getId());
            ir.setFoodItemId(i.getFoodItemId());
            ir.setFoodName(i.getFoodName());
            ir.setQuantityG(i.getQuantityG());
            ir.setServingDescription(i.getServingDescription());
            ir.setCalories(i.getCalories());
            ir.setProteinG(i.getProteinG());
            ir.setCarbsG(i.getCarbsG());
            ir.setFatG(i.getFatG());
            ir.setFiberG(i.getFiberG());
            ir.setSodiumMg(i.getSodiumMg());
            ir.setUnmatchedIngredient(i.isUnmatchedIngredient());
            ir.setNotes(i.getNotes());

            if (i.getIngredientsJson() != null && !i.getIngredientsJson().isBlank()) {
                try {
                    List<MealItemResponse.IngredientDto> ingList = objectMapper.readValue(
                        i.getIngredientsJson(),
                        new com.fasterxml.jackson.core.type.TypeReference<List<MealItemResponse.IngredientDto>>() {}
                    );
                    ir.setIngredients(ingList);
                } catch (Exception e) {
                    ir.setIngredients(null);
                }
            } else {
                ir.setIngredients(null);
            }

            return ir;
        }).collect(Collectors.toList());

        r.setItems(items);
        r.setTotalCalories(Math.round(items.stream().mapToDouble(i -> i.getCalories() != null ? i.getCalories() : 0).sum() * 10.0) / 10.0);
        r.setTotalProteinG(Math.round(items.stream().mapToDouble(i -> i.getProteinG() != null ? i.getProteinG() : 0).sum() * 10.0) / 10.0);
        r.setTotalCarbsG(Math.round(items.stream().mapToDouble(i -> i.getCarbsG() != null ? i.getCarbsG() : 0).sum() * 10.0) / 10.0);
        r.setTotalFatG(Math.round(items.stream().mapToDouble(i -> i.getFatG() != null ? i.getFatG() : 0).sum() * 10.0) / 10.0);
        r.setTotalFiberG(Math.round(items.stream().mapToDouble(i -> i.getFiberG() != null ? i.getFiberG() : 0).sum() * 10.0) / 10.0);
        r.setTotalSodiumMg(Math.round(items.stream().mapToDouble(i -> i.getSodiumMg() != null ? i.getSodiumMg() : 0).sum() * 10.0) / 10.0);

        return r;
    }

    private Double parseDoubleSafe(String val) {
        if (val == null) return null;
        try {
            return Double.parseDouble(val.replaceAll("[^0-9.]", ""));
        } catch (Exception e) {
            return null;
        }
    }

    // =========================================================================
    // DAILY MEAL REVIEW & CLINICAL NOTES
    // =========================================================================

    private Long resolveCurrentPlanIdForDailyReview(Long patientUserId) {
        return planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.APPROVED)
            .or(() -> planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.SUBMITTED))
            .or(() -> planRepo.findByPatientUserIdAndStatusInOrderByCreatedAtDesc(
                    patientUserId,
                    List.of(DietPlanStatus.UNDER_REVIEW, DietPlanStatus.PENDING_REVIEW, DietPlanStatus.CHANGES_REQUESTED))
                .stream().findFirst())
            .map(DietPlan::getId)
            .orElse(null);
    }

    public DailyMealReviewResponse getDailyReview(Long patientUserId, LocalDate date) {
        if (dailyReviewRepo == null) {
            return DailyMealReviewResponse.builder()
                .patientUserId(patientUserId)
                .dietPlanId(resolveCurrentPlanIdForDailyReview(patientUserId))
                .planDate(date)
                .status("PENDING")
                .history(Collections.emptyList())
                .build();
        }

        Optional<DailyMealReview> optReview = dailyReviewRepo.findByPatientUserIdAndPlanDate(patientUserId, date);
        Long activePlanId = null;
        if (optReview.isEmpty()) {
            activePlanId = resolveCurrentPlanIdForDailyReview(patientUserId);
            if (activePlanId != null) {
                optReview = dailyReviewRepo.findByPatientUserIdAndDietPlanIdAndPlanDate(patientUserId, activePlanId, date);
            }
        }
        if (optReview.isPresent()) {
            DailyMealReview review = optReview.get();
            List<DailyMealReviewHistoryResponse> historyList = Collections.emptyList();
            if (dailyReviewHistoryRepo != null) {
                try {
                    historyList = dailyReviewHistoryRepo.findByDailyMealReviewIdOrderByCreatedAtDesc(review.getId())
                        .stream()
                        .map(h -> DailyMealReviewHistoryResponse.builder()
                            .id(h.getId())
                            .dailyMealReviewId(h.getDailyMealReviewId())
                            .patientUserId(h.getPatientUserId())
                            .planDate(h.getPlanDate())
                            .status(h.getStatus())
                            .reviewerUserId(h.getReviewerUserId())
                            .reviewerRole(h.getReviewerRole())
                            .reviewerName(h.getReviewerName())
                            .clinicalNotes(h.getClinicalNotes())
                            .action(h.getAction())
                            .createdAt(h.getCreatedAt())
                            .build())
                        .collect(Collectors.toList());
                } catch (Exception e) {
                    log.warn("Failed to fetch daily review history: {}", e.getMessage());
                }
            }

            return DailyMealReviewResponse.builder()
                .id(review.getId())
                .patientUserId(review.getPatientUserId())
                .dietPlanId(review.getDietPlanId())
                .planDate(review.getPlanDate())
                .status(review.getStatus() != null ? review.getStatus() : "PENDING")
                .reviewerUserId(review.getReviewerUserId())
                .reviewerRole(review.getReviewerRole())
                .reviewerName(review.getReviewerName())
                .clinicalNotes(review.getClinicalNotes())
                .reviewedAt(review.getReviewedAt())
                .createdAt(review.getCreatedAt())
                .updatedAt(review.getUpdatedAt())
                .history(historyList)
                .build();
        }

        // Default PENDING response if not yet reviewed
        return DailyMealReviewResponse.builder()
            .patientUserId(patientUserId)
            .dietPlanId(activePlanId)
            .planDate(date)
            .status("PENDING")
            .reviewerUserId(null)
            .reviewerRole(null)
            .reviewerName(null)
            .clinicalNotes(null)
            .reviewedAt(null)
            .history(Collections.emptyList())
            .build();
    }

    @Transactional
    public DailyMealReviewResponse submitDailyReview(
            Long patientUserId,
            LocalDate date,
            Long reviewerUserId,
            String reviewerRole,
            String reviewerName,
            DailyReviewActionRequest req) {

        if (dailyReviewRepo == null) {
            throw new IllegalStateException("DailyMealReviewRepository is not configured");
        }

        Long activePlanId = resolveCurrentPlanIdForDailyReview(patientUserId);
        DailyMealReview review = (activePlanId != null
            ? dailyReviewRepo.findByPatientUserIdAndDietPlanIdAndPlanDate(patientUserId, activePlanId, date)
            : dailyReviewRepo.findByPatientUserIdAndPlanDate(patientUserId, date))
            .orElseGet(() -> DailyMealReview.builder()
                .patientUserId(patientUserId)
                .dietPlanId(activePlanId)
                .planDate(date)
                .status("PENDING")
                .build());

        String newStatus = req != null && req.getStatus() != null && !req.getStatus().trim().isEmpty()
            ? req.getStatus().trim().toUpperCase()
            : review.getStatus();

        // Validate allowed statuses: PENDING, APPROVED, CHANGES_REQUESTED, REJECTED
        if (!"APPROVED".equals(newStatus) && !"CHANGES_REQUESTED".equals(newStatus) && !"REJECTED".equals(newStatus) && !"PENDING".equals(newStatus)) {
            newStatus = "PENDING";
        }

        String action = req != null && req.getStatus() != null && !req.getStatus().trim().isEmpty()
            ? req.getStatus().trim().toUpperCase()
            : "NOTES_UPDATED";

        review.setStatus(newStatus);
        review.setReviewerUserId(reviewerUserId);
        review.setReviewerRole(reviewerRole);
        review.setReviewerName(reviewerName);
        if (req != null && req.getClinicalNotes() != null) {
            review.setClinicalNotes(req.getClinicalNotes().trim());
        }
        review.setReviewedAt(LocalDateTime.now());

        if (review.getDietPlanId() == null && activePlanId != null) {
            review.setDietPlanId(activePlanId);
        }

        DailyMealReview saved = dailyReviewRepo.save(review);

        if (dailyReviewHistoryRepo != null) {
            DailyMealReviewHistory history = DailyMealReviewHistory.builder()
                .dailyMealReviewId(saved.getId())
                .patientUserId(patientUserId)
                .planDate(date)
                .status(newStatus)
                .reviewerUserId(reviewerUserId)
                .reviewerRole(reviewerRole)
                .reviewerName(reviewerName)
                .clinicalNotes(saved.getClinicalNotes())
                .action(action)
                .build();
            dailyReviewHistoryRepo.save(history);
        }

        // Send patient notification if appropriate
        try {
            if (notifService != null) {
                String roleDisplay = "DOCTOR".equalsIgnoreCase(reviewerRole) ? "Doctor" : "Dietitian";
                String msg;
                if ("APPROVED".equals(newStatus)) {
                    msg = roleDisplay + " " + reviewerName + " approved your meals for " + date + ".";
                } else if ("CHANGES_REQUESTED".equals(newStatus)) {
                    msg = roleDisplay + " " + reviewerName + " requested changes for your meals on " + date + ".";
                } else {
                    msg = roleDisplay + " " + reviewerName + " recorded clinical instructions for " + date + ".";
                }
                notifService.createNotification(patientUserId, NotificationType.DIET_PLAN_UPDATED.name(), "Daily Meal Review Update", msg, null);
            }
        } catch (Exception e) {
            log.warn("Failed to create notification for daily review: {}", e.getMessage());
        }

        return getDailyReview(patientUserId, date);
    }

    public void setDailyReviewRepo(DailyMealReviewRepository repo) {
        this.dailyReviewRepo = repo;
    }

    public void setDailyReviewHistoryRepo(DailyMealReviewHistoryRepository repo) {
        this.dailyReviewHistoryRepo = repo;
    }
}
