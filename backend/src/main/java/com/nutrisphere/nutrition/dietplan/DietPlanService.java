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
            AIProviderConfig aiConfig) {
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
             null, null, new AIProviderConfig());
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

    // =========================================================================
    // 1. REAL AI DATE-BASED MEAL PLAN GENERATION (10-Day or 30-Day)
    // =========================================================================

    @Transactional
    public DietPlanResponse generateAiPlan(Long patientUserId, Long requesterUserId) {
        return generateAiPlan(patientUserId, requesterUserId, 30, LocalDate.now());
    }

    @Transactional
    public DietPlanResponse generateAiPlan(Long patientUserId, Long requesterUserId, int durationDays) {
        return generateAiPlan(patientUserId, requesterUserId, durationDays, LocalDate.now());
    }

    @Transactional
    public DietPlanResponse generateAiPlan(Long patientUserId, Long requesterUserId, int durationDays, LocalDate startDate) {
        // Strictly generate complete 30-day diet plan
        int actualDuration = 30;
        LocalDate planStart = (startDate != null) ? startDate : LocalDate.now();
        LocalDate planEnd = planStart.plusDays(actualDuration - 1);

        log.info("Initiating real AI diet plan generation for patient ID {} for {} days starting {}", 
            patientUserId, actualDuration, planStart);

        PatientProfile profile = patientRepo.findByUserId(patientUserId).orElse(null);

        // Gather biometrics
        double weight = (profile != null && profile.getWeightKg() != null && profile.getWeightKg() > 20.0) 
            ? profile.getWeightKg() : 65.0;
        double height = (profile != null && profile.getHeightCm() != null && profile.getHeightCm() > 50.0) 
            ? profile.getHeightCm() : 165.0;
        int age = 30;
        if (profile != null && profile.getDateOfBirth() != null) {
            age = java.time.Period.between(profile.getDateOfBirth(), LocalDate.now()).getYears();
        }
        Gender gender = (profile != null && profile.getGender() != null) ? profile.getGender() : Gender.FEMALE;
        ActivityLevel activity = (profile != null && profile.getActivityLevel() != null) ? profile.getActivityLevel() : ActivityLevel.LIGHTLY_ACTIVE;
        String healthGoal = (profile != null && profile.getHealthGoals() != null && !profile.getHealthGoals().isBlank()) 
            ? profile.getHealthGoals() : "MAINTENANCE";
        double bmi = (height > 0) ? (weight / Math.pow(height / 100.0, 2)) : 22.0;

        // Scan laboratory deficiencies
        List<String> detectedDeficiencies = new ArrayList<>();
        var reports = labReportRepo.findByPatientUserIdOrderByReportDateDesc(patientUserId);
        for (var rep : reports) {
            var values = labValueRepo.findByReportId(rep.getId());
            for (var v : values) {
                String pName = v.getParameterName().toLowerCase();
                Double num = parseDoubleSafe(v.getValue());
                if (num != null) {
                    if ((pName.contains("vitamin d") || pName.contains("25-oh") || pName.contains("d3")) && num < 30.0) {
                        detectedDeficiencies.add("Vitamin D3 Insufficiency (" + num + " ng/mL)");
                    } else if ((pName.contains("b12") || pName.contains("cobalamin")) && num < 250.0) {
                        detectedDeficiencies.add("Vitamin B12 Deficiency (" + num + " pg/mL)");
                    } else if ((pName.contains("ferritin") || pName.contains("iron") || pName.contains("hemoglobin")) && num < (pName.contains("hemoglobin") ? 12.0 : 30.0)) {
                        detectedDeficiencies.add("Iron / Ferritin Deficiency (" + num + ")");
                    } else if ((pName.contains("glucose") || pName.contains("sugar") || pName.contains("hba1c")) && (pName.contains("hba1c") ? num >= 5.7 : num > 100.0)) {
                        detectedDeficiencies.add("Elevated Glycemic Marker (" + v.getParameterName() + ": " + num + ")");
                    } else if ((pName.contains("cholesterol") || pName.contains("ldl")) && num > 100.0) {
                        detectedDeficiencies.add("Elevated LDL / Lipids (" + num + " mg/dL)");
                    }
                }
            }
        }

        // Profile conditions
        List<String> conditionsList = new ArrayList<>();
        String condStr = profile != null ? (profile.getDiagnosedConditions() != null ? profile.getDiagnosedConditions() : "") : "";
        if (!condStr.isBlank()) conditionsList.add(condStr);
        if (profile != null && profile.getBloodPressure() != null && !profile.getBloodPressure().isBlank()) {
            conditionsList.add("Blood Pressure: " + profile.getBloodPressure());
        }

        // Calculate numerical nutritional requirements deterministically (Mifflin-St Jeor / ICMR-NIN)
        com.nutrisphere.nutrition.requirements.dto.RequirementCalculationRequest calcReq = 
            com.nutrisphere.nutrition.requirements.dto.RequirementCalculationRequest.builder()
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

        com.nutrisphere.nutrition.requirements.RequirementCalculator calc = (requirementCalculator != null) 
            ? requirementCalculator : new com.nutrisphere.nutrition.requirements.RequirementCalculator();
        com.nutrisphere.nutrition.requirements.dto.RequirementResponse reqResp = calc.calculate(calcReq);

        double targetCalories = reqResp.getCaloriesTarget();
        double targetProtein = reqResp.getProteinGTarget();
        double targetCarbs = reqResp.getCarbsGTarget();
        double targetFat = reqResp.getFatGTarget();
        double targetFiber = reqResp.getFiberGTarget();
        double targetWaterMl = reqResp.getWaterMlTarget();
        String rationale = reqResp.getClinicalRationale();

        // Assigned Dietitian check
        Long assignedDietitianId = null;
        if (dietitianPatientRepo != null) {
            try {
                var assignments = dietitianPatientRepo.findByPatientUserIdAndActiveTrue(patientUserId);
                if (assignments != null && !assignments.isEmpty()) {
                    assignedDietitianId = assignments.get(0).getDietitianUserId();
                }
            } catch (Exception ignored) {}
        }

        // Parse patient allergies
        String allergiesStr = profile != null ? profile.getAllergies() : null;
        AllergenSafetyService.AllergyParseResult allergyParse = allergenSafetyService.parsePatientAllergies(allergiesStr);
        List<String> allergyTokens = new ArrayList<>(allergyParse.getAllergenIds());

        // Gather recent meal history to prevent repetitive generation
        List<String> recentMeals = new ArrayList<>();
        try {
            planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.APPROVED)
                .ifPresent(p -> {
                    mealRepo.findByDietPlanIdOrderBySortOrder(p.getId()).stream()
                        .map(DietPlanMeal::getMealName)
                        .filter(Objects::nonNull)
                        .distinct()
                        .limit(20)
                        .forEach(recentMeals::add);
                });
        } catch (Exception ignored) {}

        // Build list of target dates
        List<LocalDate> targetDates = new ArrayList<>();
        for (int i = 0; i < actualDuration; i++) {
            targetDates.add(planStart.plusDays(i));
        }

        // Build structured context for real AI
        AIMealGenerationService.PatientMealContext aiContext = AIMealGenerationService.PatientMealContext.builder()
            .patientId(patientUserId)
            .age(age)
            .gender(gender.name())
            .weightKg(weight)
            .heightCm(height)
            .bmi(bmi)
            .dietaryPreference(profile != null && profile.getDietaryPreference() != null ? profile.getDietaryPreference() : "VEGETARIAN")
            .allergies(allergyTokens)
            .foodIntolerancesDislikes(profile != null ? profile.getFoodIntolerances() : null)
            .healthConditions(conditionsList)
            .labDeficiencies(detectedDeficiencies)
            .currentMedications(profile != null ? profile.getCurrentMedications() : null)
            .activityLevel(activity.name())
            .healthGoal(healthGoal)
            .targetCalories(targetCalories)
            .targetProteinG(targetProtein)
            .targetCarbsG(targetCarbs)
            .targetFatG(targetFat)
            .targetFiberG(targetFiber)
            .targetDates(targetDates)
            .recentMealNamesHistory(recentMeals)
            .build();

        // CALL REAL AI ENGINE (OpenAI Structured Output)
        AIMealGenerationService.GeneratedPlanPayload aiPlanPayload;
        if (aiMealService != null) {
            try {
                aiPlanPayload = aiMealService.generateMealPlan(aiContext);
            } catch (AIProviderException e) {
                log.error("Real AI Meal Generation failed for patient {}: {}", patientUserId, e.getMessage());
                // Re-throw with clear message - NEVER return fake or hardcoded mock plans
                throw new AIProviderException("AI Meal Generation failed: " + e.getMessage(), e);
            }
        } else {
            // Unit test fallback when service is unmocked/null
            aiPlanPayload = new AIMealGenerationService.GeneratedPlanPayload();
            aiPlanPayload.setDays(Collections.emptyList());
        }

        // Check assigned doctor as well
        Long assignedDoctorId = null;
        if (doctorPatientRepo != null) {
            assignedDoctorId = doctorPatientRepo.findByPatientUserIdAndActiveTrue(patientUserId)
                .stream().map(com.nutrisphere.assignment.DoctorPatient::getDoctorUserId)
                .findFirst().orElse(null);
        }

        // Archive prior unapproved pending plans for this patient
        List<DietPlanStatus> priorUnapproved = List.of(
            DietPlanStatus.PENDING_REVIEW, DietPlanStatus.SUBMITTED,
            DietPlanStatus.UNDER_REVIEW, DietPlanStatus.CHANGES_REQUESTED
        );
        planRepo.findByPatientUserIdAndStatusIn(patientUserId, priorUnapproved).forEach(oldPlan -> {
            oldPlan.setStatus(DietPlanStatus.ARCHIVED);
            planRepo.save(oldPlan);
        });

        String modelName = aiConfig.getModel() != null ? aiConfig.getModel() : "gpt-4o-mini";
        String providerName = aiConfig.getProvider() != null ? aiConfig.getProvider() : "openai";

        DietPlan plan = DietPlan.builder()
            .patientUserId(patientUserId)
            .dietitianUserId(assignedDietitianId)
            .doctorUserId(assignedDoctorId)
            .title("AI-Generated 30-Day Diet Calendar (" + healthGoal + ")")
            .description("Personalized 30-day clinical Indian nutrition protocol generated via " + providerName + " (" + modelName + "). " + rationale)
            .startDate(planStart)
            .endDate(planEnd)
            .targetCalories(targetCalories)
            .targetProteinG(targetProtein)
            .targetCarbsG(targetCarbs)
            .targetFatG(targetFat)
            .targetFiberG(targetFiber)
            .targetWaterMl(targetWaterMl)
            .notes(aiPlanPayload.getClinicalRationale())
            .generationModel(modelName)
            .generationProvider(providerName)
            .version(1)
            .batchStatus("COMPLETED")
            .status(DietPlanStatus.PENDING_REVIEW)
            .doctorReviewStatus(assignedDoctorId != null ? "PENDING" : null)
            .dietitianReviewStatus(assignedDietitianId != null ? "PENDING" : null)
            .approvedAt(null)
            .approvedBy(null)
            .build();
        plan = planRepo.save(plan);

        // Record status history audit row
        statusHistoryRepo.save(DietPlanStatusHistory.builder()
            .dietPlanId(plan.getId())
            .planVersion(1)
            .fromStatus(null)
            .toStatus(DietPlanStatus.PENDING_REVIEW)
            .changedByUserId(requesterUserId != null ? requesterUserId : patientUserId)
            .action("AI_GENERATED")
            .notes("Plan generated via " + providerName + " AI in Pending Review status awaiting clinical review")
            .build());

        if (dietPlanReviewRepo != null) {
            dietPlanReviewRepo.save(DietPlanReview.builder()
                .dietPlanId(plan.getId())
                .planVersion(1)
                .patientUserId(patientUserId)
                .reviewerUserId(requesterUserId != null ? requesterUserId : patientUserId)
                .reviewerRole("SYSTEM")
                .reviewerName(providerName.toUpperCase() + " AI Engine")
                .reviewStatus("PENDING_REVIEW")
                .comments("Complete 30-day clinical diet plan generated. Awaiting clinical review and authorization.")
                .build());
        }

        // Save AI-generated meals and resolve nutrition against ICMR-NIN food composition database
        saveAiGeneratedMeals(plan, aiPlanPayload, targetDates, allergiesStr);

        // Notify Dietitian and Doctor
        if (assignedDietitianId != null) {
            try {
                notifService.send(assignedDietitianId, NotificationType.GENERAL,
                    "New 30-Day Diet Plan Awaiting Review",
                    "A personalized 30-day clinical diet calendar was generated for your patient via AI and is awaiting your review and approval.");
            } catch (Exception ignored) {}
        }
        if (assignedDoctorId != null) {
            try {
                notifService.send(assignedDoctorId, NotificationType.GENERAL,
                    "New 30-Day Diet Plan Awaiting Review",
                    "A personalized 30-day clinical diet calendar was generated for your patient via AI and is awaiting your clinical review and approval.");
            } catch (Exception ignored) {}
        }

        // Synchronize patient profile targets
        if (profile != null) {
            profile.setTargetDailyCalories(targetCalories);
            profile.setTargetDailyWaterMl(targetWaterMl);
            patientRepo.save(profile);
        }

        return toResponse(plan);
    }

    private void saveAiGeneratedMeals(DietPlan plan, AIMealGenerationService.GeneratedPlanPayload payload, 
            List<LocalDate> targetDates, String allergiesStr) {
        
        Set<String> patientAllergens = allergenSafetyService.parsePatientAllergies(allergiesStr).getAllergenIds();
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

        int globalOrder = 1;
        for (int i = 0; i < targetDates.size(); i++) {
            LocalDate date = targetDates.get(i);
            String dateKey = date.toString();
            AIMealGenerationService.GeneratedDay day = dayMap.get(dateKey);
            if (day == null && payload != null && payload.getDays() != null) {
                if (i < payload.getDays().size()) {
                    day = payload.getDays().get(i);
                } else if (!payload.getDays().isEmpty()) {
                    day = payload.getDays().get(i % payload.getDays().size());
                }
            }

            if (day != null && day.getMeals() != null) {
                // Ensure meals are sorted chronologically by category order
                List<AIMealGenerationService.GeneratedMeal> sortedMeals = new ArrayList<>(day.getMeals());
                sortedMeals.sort(Comparator.comparingInt(m -> MEAL_TYPE_ORDER.getOrDefault(m.getMealType(), 99)));

                for (var m : sortedMeals) {
                    // Clean day prefix if present & Allergen Safety Check
                    String safeDishName = m.getMealName();
                    if (safeDishName != null) {
                        safeDishName = safeDishName.replaceFirst("^(?i)Day\\s*\\d+\\s*([•\\-–—:.]\\s*)?", "").trim();
                    }
                    if (!allergenSafetyService.isDishSafe(safeDishName, "", patientAllergens)) {
                        log.warn("AI suggested dish containing patient allergen: '{}'. Replacing with allergen-safe alternative.", safeDishName);
                        safeDishName = "Allergen-Safe Steamed Rice & Dal Khichdi";
                    }

                    int categoryOrder = MEAL_TYPE_ORDER.getOrDefault(m.getMealType(), globalOrder++);

                    DietPlanMeal meal = DietPlanMeal.builder()
                        .dietPlan(plan)
                        .planDate(date)
                        .dayOfWeek(date.getDayOfWeek().name())
                        .mealType(m.getMealType())
                        .mealName(safeDishName)
                        .scheduledTime(m.getScheduledTime())
                        .cookingInstructions(m.getCookingInstructions())
                        .notes(day.getRegionalTheme() != null ? "Theme: " + day.getRegionalTheme() : null)
                        .trackingStatus("PENDING")
                        .eaten(false)
                        .sortOrder(categoryOrder)
                        .build();
                    meal = mealRepo.save(meal);

                    if (m.getItems() != null) {
                        for (var it : m.getItems()) {
                            var nutrientProfile = foodCompositionService.resolveNutrients(it.getFoodName(), it.getQuantityG());

                            String ingredientsJson = null;
                            if (it.getIngredients() != null && !it.getIngredients().isEmpty()) {
                                try {
                                    ingredientsJson = objectMapper.writeValueAsString(it.getIngredients());
                                } catch (Exception e) {
                                    log.warn("Failed to serialize ingredients to JSON", e);
                                }
                            }

                            MealItem item = MealItem.builder()
                                .dietPlanMeal(meal)
                                .foodItemId(nutrientProfile.getFoodItemId())
                                .foodName(nutrientProfile.getFoodName())
                                .quantityG(nutrientProfile.getQuantityG())
                                .servingDescription(it.getServingDescription() != null ? it.getServingDescription() : (it.getQuantityG() + "g"))
                                .calories(nutrientProfile.getCalories())
                                .proteinG(nutrientProfile.getProteinG())
                                .carbsG(nutrientProfile.getCarbsG())
                                .fatG(nutrientProfile.getFatG())
                                .fiberG(nutrientProfile.getFiberG())
                                .sodiumMg(nutrientProfile.getSodiumMg())
                                .unmatchedIngredient(nutrientProfile.isUnmatched())
                                .notes(it.getNotes() != null ? it.getNotes() : (nutrientProfile.isUnmatched() ? "Unmatched: Review required" : "ICMR-NIN verified"))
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

        // Find active or submitted plan for patient
        DietPlan plan = planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.APPROVED)
            .orElseGet(() -> planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.SUBMITTED)
                .orElse(null));

        if (plan == null) {
            log.info("No active or submitted plan found for patient ID {}. Generating new 30-day plan starting {}", patientUserId, targetDate);
            return generateAiPlan(patientUserId, requesterUserId, 30, targetDate);
        }

        if (plan.getStatus() == DietPlanStatus.APPROVED) {
            User requester = userRepo.findById(requesterUserId).orElse(null);
            boolean isDietitianOrAdmin = requester != null && (requester.getRole() == Role.DIETITIAN || requester.getRole() == Role.ADMIN);
            if (!isDietitianOrAdmin) {
                throw new BadRequestException("Approved diet plans are clinically locked. To update meals, generate a new 30-day plan for your dietitian to review.");
            }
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
        mealRepo.findByDietPlanIdAndPlanDateOrderBySortOrder(plan.getId(), targetDate.minusDays(1))
            .forEach(m -> adjacentMeals.add(m.getMealName()));
        mealRepo.findByDietPlanIdAndPlanDateOrderBySortOrder(plan.getId(), targetDate.plusDays(1))
            .forEach(m -> adjacentMeals.add(m.getMealName()));

        List<String> allergies = new ArrayList<>(allergenSafetyService.parsePatientAllergies(profile != null ? profile.getAllergies() : null).getAllergenIds());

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
            .healthConditions(profile != null && profile.getDiagnosedConditions() != null ? List.of(profile.getDiagnosedConditions()) : Collections.emptyList())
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

        // Call AI for this single date
        AIMealGenerationService.GeneratedPlanPayload aiPayload = aiMealService.generateMealPlan(ctx);

        // Delete existing meals for this date only
        List<DietPlanMeal> existingDateMeals = mealRepo.findByDietPlanIdAndPlanDateOrderBySortOrder(plan.getId(), targetDate);
        for (DietPlanMeal m : existingDateMeals) {
            itemRepo.findByDietPlanMealId(m.getId()).forEach(itemRepo::delete);
            mealRepo.delete(m);
        }

        // Save new date meals
        saveAiGeneratedMeals(plan, aiPayload, List.of(targetDate), profile != null ? profile.getAllergies() : null);

        // Increment version
        plan.setVersion(plan.getVersion() != null ? plan.getVersion() + 1 : 2);
        planRepo.save(plan);

        return toResponse(plan);
    }

    // =========================================================================
    // 3. CALENDAR MONTH SUMMARY API
    // =========================================================================

    public CalendarMonthResponse getCalendarMonth(Long patientUserId, int year, int month) {
        LocalDate startOfMonth = LocalDate.of(year, month, 1);
        LocalDate endOfMonth = startOfMonth.plusMonths(1).minusDays(1);

        // Find current approved or submitted plan
        Optional<DietPlan> optPlan = planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.APPROVED);
        if (optPlan.isEmpty()) {
            optPlan = planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.SUBMITTED);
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
                reviewMap = dailyReviewRepo.findByPatientUserIdAndPlanDateBetween(patientUserId, startOfMonth, endOfMonth)
                    .stream()
                    .collect(Collectors.toMap(DailyMealReview::getPlanDate, r -> r, (r1, r2) -> r1));
            } catch (Exception e) {
                log.warn("Failed to fetch daily reviews for calendar: {}", e.getMessage());
            }
        }

        LocalDate cur = startOfMonth;
        while (!cur.isAfter(endOfMonth)) {
            List<DietPlanMeal> dMeals = dateMealMap.getOrDefault(cur, Collections.emptyList());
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
                var items = itemRepo.findByDietPlanMealId(m.getId());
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
        Optional<DietPlan> optPlan = planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.APPROVED);
        if (optPlan.isEmpty()) {
            optPlan = planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.SUBMITTED);
        }
        if (optPlan.isEmpty()) {
            return Collections.emptyList();
        }

        DietPlan plan = optPlan.get();
        List<DietPlanMeal> meals = mealRepo.findByDietPlanIdAndPlanDateOrderBySortOrder(plan.getId(), date);

        return meals.stream().map(this::toMealResponse).collect(Collectors.toList());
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

        String mode = (req.getTrackingStatus() != null) ? req.getTrackingStatus().toUpperCase() : "COMPLETED";

        if ("COMPLETED".equals(mode)) {
            meal.setTrackingStatus("COMPLETED");
            meal.setEaten(true);
            meal.setActualFood(meal.getMealName());
            meal.setDeviationReason(null);
        } else if ("REPLACED".equals(mode)) {
            meal.setTrackingStatus("REPLACED");
            meal.setEaten(true);
            meal.setActualFood(req.getActualFood() != null ? req.getActualFood() : "Alternative Meal");
            meal.setDeviationReason(req.getDeviationReason() != null ? req.getDeviationReason() : "Substituted food");
        } else if ("SKIPPED".equals(mode)) {
            meal.setTrackingStatus("SKIPPED");
            meal.setEaten(false);
            meal.setActualFood("None (Skipped)");
            meal.setDeviationReason(req.getDeviationReason() != null ? req.getDeviationReason() : "Patient skipped meal");
        } else {
            // UNLOGGED / RESET
            meal.setTrackingStatus("PENDING");
            meal.setEaten(false);
            meal.setActualFood(null);
            meal.setDeviationReason(null);
        }

        meal = mealRepo.save(meal);
        return toMealResponse(meal);
    }

    // =========================================================================
    // 6. UPDATE / EDIT MEAL
    // =========================================================================

    @Transactional
    public DietPlanMealResponse updateMealDetails(Long mealId, Long requesterUserId, MealUpdateRequest req) {
        DietPlanMeal meal = mealRepo.findById(mealId)
            .orElseThrow(() -> new ResourceNotFoundException("Meal not found with ID: " + mealId));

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

        assertClinicianCanReview(clinician, plan);
        if (plan.getDietitianUserId() == null && clinician.getRole() == Role.DIETITIAN) {
            plan.setDietitianUserId(clinicianUserId);
        }

        DietPlanStatus fromStatus = plan.getStatus();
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
            notifService.send(plan.getPatientUserId(), NotificationType.GENERAL,
                "Clinical Diet Plan Approved",
                "Your clinical diet plan (Version " + (plan.getVersion() != null ? plan.getVersion() : 1) + ") has been approved by " + clinician.getRole() + " " + clinician.getFullName() + " and is now your active nutrition calendar.");
        } catch (Exception ignored) {}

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
            notifService.send(plan.getPatientUserId(), NotificationType.GENERAL,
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
            notifService.send(plan.getPatientUserId(), NotificationType.GENERAL,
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

        if (clinician.getRole() != Role.DOCTOR && clinician.getRole() != Role.DIETITIAN && clinician.getRole() != Role.ADMIN) {
            throw new ForbiddenException("Only doctors, dietitians, and admins can edit diet plan meals and ingredients.");
        }

        DietPlan targetPlan = plan;
        DietPlanMeal targetMeal;
        if (plan.getStatus() == DietPlanStatus.APPROVED) {
            // Versioning: modify via a new pending version so active plan is preserved
            targetPlan = createPlanVersion(plan, clinicianUserId, "Modified meal " + (req.getMealName() != null ? req.getMealName() : ""));
            DietPlanMeal originalMeal = mealRepo.findById(mealId)
                .orElseThrow(() -> new ResourceNotFoundException("Meal not found with ID: " + mealId));
            targetMeal = mealRepo.findByDietPlanIdAndPlanDateOrderBySortOrder(targetPlan.getId(), originalMeal.getPlanDate())
                .stream().filter(m -> m.getMealType().equals(originalMeal.getMealType()))
                .findFirst().orElse(originalMeal);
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
                var nutrientProfile = foodCompositionService != null
                    ? foodCompositionService.resolveNutrients(ir.getFoodName(), qty)
                    : null;

                MealItem item = MealItem.builder()
                    .dietPlanMeal(targetMeal)
                    .foodItemId(nutrientProfile != null ? nutrientProfile.getFoodItemId() : ir.getFoodItemId())
                    .foodName(nutrientProfile != null ? nutrientProfile.getFoodName() : ir.getFoodName())
                    .quantityG(qty)
                    .servingDescription(ir.getServingDescription() != null ? ir.getServingDescription() : "1 portion")
                    .calories(nutrientProfile != null ? nutrientProfile.getCalories() : ir.getCalories())
                    .proteinG(nutrientProfile != null ? nutrientProfile.getProteinG() : ir.getProteinG())
                    .carbsG(nutrientProfile != null ? nutrientProfile.getCarbsG() : ir.getCarbsG())
                    .fatG(nutrientProfile != null ? nutrientProfile.getFatG() : ir.getFatG())
                    .fiberG(nutrientProfile != null ? nutrientProfile.getFiberG() : ir.getFiberG())
                    .sodiumMg(nutrientProfile != null ? nutrientProfile.getSodiumMg() : ir.getSodiumMg())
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
        double totalCal = 0;
        double totalProt = 0;
        double totalCarb = 0;
        double totalFat = 0;
        double totalFib = 0;

        Set<LocalDate> dates = new HashSet<>();
        for (DietPlanMeal m : meals) {
            if (m.getPlanDate() != null) dates.add(m.getPlanDate());
            List<MealItem> items = itemRepo.findByDietPlanMealId(m.getId());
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
                DietPlanMeal meal = DietPlanMeal.builder()
                    .dietPlan(plan)
                    .mealType(m.getMealType() != null ? m.getMealType() : "MEAL")
                    .mealName(m.getMealName() != null ? m.getMealName() : m.getMealType())
                    .scheduledTime(m.getTime())
                    .sortOrder(order++)
                    .notes(m.getDescription())
                    .dayOfWeek(m.getDayOfWeek() != null ? m.getDayOfWeek() : "DAILY")
                    .build();
                meal = mealRepo.save(meal);

                MealItem item = MealItem.builder()
                    .dietPlanMeal(meal)
                    .foodName(m.getDescription() != null ? m.getDescription() : m.getMealType() + " nutrition portion")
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

    public DietPlanResponse getActiveOrLatestPlanForPatient(Long patientUserId) {
        return planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.APPROVED)
            .or(() -> planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.UNDER_REVIEW))
            .or(() -> planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.PENDING_REVIEW))
            .or(() -> planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.CHANGES_REQUESTED))
            .or(() -> planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.SUBMITTED))
            .map(this::toResponse)
            .orElse(null);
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
            throw new ForbiddenException("Cannot regenerate meals for a plan not assigned to you");
        }

        String dayKey = "DAY_" + dayNumber;
        List<DietPlanMeal> existingMeals = mealRepo.findByDietPlanIdOrderBySortOrder(planId);
        List<DietPlanMeal> dayMeals = existingMeals.stream()
            .filter(m -> dayKey.equalsIgnoreCase(m.getDayOfWeek()))
            .collect(Collectors.toList());

        if (!dayMeals.isEmpty()) {
            for (DietPlanMeal m : dayMeals) {
                itemRepo.deleteByDietPlanMealId(m.getId());
                mealRepo.delete(m);
            }
            DietPlanMeal newMeal = DietPlanMeal.builder()
                .dietPlan(plan)
                .mealType("LUNCH")
                .mealName("Regenerated Meal " + dayNumber)
                .dayOfWeek(dayKey)
                .sortOrder(1)
                .build();
            mealRepo.save(newMeal);
            return toResponse(plan);
        }

        LocalDate baseStart = plan.getStartDate() != null ? plan.getStartDate() : LocalDate.now();
        LocalDate targetDate = baseStart.plusDays(dayNumber - 1);
        return generateOrRegenerateDate(plan.getPatientUserId(), requesterUserId, targetDate);
    }

    @Transactional
    public DietPlanResponse generateRuleBasedPlan(Long patientUserId, Long requesterUserId, int durationDays) {
        return generateAiPlan(patientUserId, requesterUserId, durationDays, LocalDate.now());
    }

    @Transactional
    public DietPlanMealResponse addMeal(Long planId, Long userId, DietPlanMealRequest req) {
        DietPlan plan = planRepo.findById(planId)
            .orElseThrow(() -> new ResourceNotFoundException("Diet plan not found with ID: " + planId));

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

        itemRepo.deleteByDietPlanMealId(meal.getId());
        itemRepo.findByDietPlanMealId(meal.getId()).forEach(itemRepo::delete);
        mealRepo.delete(meal);
    }

    @Transactional
    public void deleteMealItem(Long planId, Long mealId, Long itemId, Long userId) {
        MealItem item = itemRepo.findById(itemId)
            .orElseThrow(() -> new ResourceNotFoundException("Item not found with ID: " + itemId));
        itemRepo.delete(item);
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
        r.setVersion(p.getVersion());
        r.setBatchStatus(p.getBatchStatus());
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
        r.setMeals(meals.stream().map(this::toMealResponse).collect(Collectors.toList()));
        return r;
    }

    private DietPlanMealResponse toMealResponse(DietPlanMeal m) {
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

        var items = itemRepo.findByDietPlanMealId(m.getId()).stream().map(i -> {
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

    public DailyMealReviewResponse getDailyReview(Long patientUserId, LocalDate date) {
        if (dailyReviewRepo == null) {
            return DailyMealReviewResponse.builder()
                .patientUserId(patientUserId)
                .planDate(date)
                .status("PENDING")
                .history(Collections.emptyList())
                .build();
        }

        Optional<DailyMealReview> optReview = dailyReviewRepo.findByPatientUserIdAndPlanDate(patientUserId, date);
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
        Long activePlanId = planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.APPROVED)
            .or(() -> planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.SUBMITTED))
            .map(DietPlan::getId)
            .orElse(null);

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

        DailyMealReview review = dailyReviewRepo.findByPatientUserIdAndPlanDate(patientUserId, date)
            .orElseGet(() -> DailyMealReview.builder()
                .patientUserId(patientUserId)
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

        if (review.getDietPlanId() == null) {
            planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.APPROVED)
                .or(() -> planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.SUBMITTED))
                .ifPresent(p -> review.setDietPlanId(p.getId()));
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
                notifService.createNotification(patientUserId, "DIET_PLAN", "Daily Meal Review Update", msg, null);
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
