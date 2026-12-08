package com.nutrisphere.nutrition.dietplan;

import com.nutrisphere.common.enums.ActivityLevel;
import com.nutrisphere.common.enums.Gender;
import com.nutrisphere.exception.BadRequestException;
import com.nutrisphere.integrations.ai.AIMealGenerationService;
import com.nutrisphere.integrations.ai.AIMealGenerationService.*;
import com.nutrisphere.integrations.ai.AIProviderConfig;
import com.nutrisphere.integrations.ai.AIProviderException;
import com.nutrisphere.medical.condition.PatientCondition;
import com.nutrisphere.medical.condition.PatientConditionRepository;
import com.nutrisphere.medical.laboratory.LaboratoryReportRepository;
import com.nutrisphere.medical.laboratory.LaboratoryValueRepository;
import com.nutrisphere.notification.NotificationService;
import com.nutrisphere.nutrition.dietplan.dto.DietPlanResponse;
import com.nutrisphere.nutrition.dietplan.dto.PlanValidationReport;
import com.nutrisphere.nutrition.food.FoodCompositionService;
import com.nutrisphere.nutrition.food.FoodRepository;
import com.nutrisphere.nutrition.safety.AllergenSafetyService;
import com.nutrisphere.patient.PatientProfile;
import com.nutrisphere.patient.PatientRepository;
import com.nutrisphere.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PlanGenerationReliabilityTest {

    @Mock private DietPlanRepository planRepo;
    @Mock private DietPlanMealRepository mealRepo;
    @Mock private MealItemRepository itemRepo;
    @Mock private UserRepository userRepo;
    @Mock private PatientRepository patientRepo;
    @Mock private PatientConditionRepository conditionRepo;
    @Mock private LaboratoryReportRepository labReportRepo;
    @Mock private LaboratoryValueRepository labValueRepo;
    @Mock private NotificationService notifService;
    @Mock private DietPlanStatusHistoryRepository statusHistoryRepo;
    @Mock private AIMealGenerationService aiMealService;
    @Mock private FoodRepository foodRepo;

    private AllergenSafetyService allergenSafetyService;
    private FoodCompositionService foodCompositionService;
    private RuleBasedMealPlanGenerator ruleBasedGenerator;
    private PlanPostGenerationValidator validator;
    private PlanValidationProperties validationProps;

    @BeforeEach
    void setUp() {
        allergenSafetyService = new AllergenSafetyService();
        allergenSafetyService.init();
        foodCompositionService = new FoodCompositionService(foodRepo);
        validationProps = new PlanValidationProperties();
        ruleBasedGenerator = new RuleBasedMealPlanGenerator(allergenSafetyService, foodCompositionService);
        validator = new PlanPostGenerationValidator(allergenSafetyService, ruleBasedGenerator, validationProps);
    }

    private DietPlanService buildService(AIProviderConfig config) {
        return new DietPlanService(
            planRepo, mealRepo, itemRepo, userRepo, patientRepo, conditionRepo,
            labReportRepo, labValueRepo, notifService, statusHistoryRepo,
            allergenSafetyService, aiMealService, foodCompositionService,
            config, ruleBasedGenerator, validator, validationProps
        );
    }

    private void stubCommonPersistence() {
        when(labReportRepo.findByPatientUserIdOrderByReportDateDesc(any())).thenReturn(Collections.emptyList());
        when(planRepo.findByPatientUserIdAndStatusIn(any(), any())).thenReturn(Collections.emptyList());
        when(planRepo.save(any(DietPlan.class))).thenAnswer(inv -> {
            DietPlan p = inv.getArgument(0);
            if (p.getId() == null) p.setId(500L);
            return p;
        });
        when(mealRepo.save(any(DietPlanMeal.class))).thenAnswer(inv -> {
            DietPlanMeal m = inv.getArgument(0);
            if (m.getId() == null) m.setId(new Random().nextLong(1, 10000));
            return m;
        });
        when(itemRepo.save(any(MealItem.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void generatePlan_WhenAiDisabledOrUnconfigured_FallsBackToRuleBasedNeverFails() {
        AIProviderConfig disabledConfig = new AIProviderConfig();
        disabledConfig.setEnabled(false);
        disabledConfig.setApiKey("");

        DietPlanService service = buildService(disabledConfig);
        stubCommonPersistence();

        PatientProfile profile = PatientProfile.builder()
            .dateOfBirth(LocalDate.of(1994, 5, 10))
            .weightKg(70.0)
            .heightCm(172.0)
            .gender(Gender.MALE)
            .activityLevel(ActivityLevel.MODERATELY_ACTIVE)
            .dietaryPreference("VEGETARIAN")
            .allergies("peanuts, dairy")
            .build();
        when(patientRepo.findByUserId(10L)).thenReturn(Optional.of(profile));

        DietPlanResponse resp = service.generatePlan(10L, 10L, 7, LocalDate.of(2026, 12, 1), true);

        assertNotNull(resp);
        assertEquals(GenerationSource.RULE_BASED, resp.getGenerationSource());
        assertEquals(DietPlanStatus.PENDING_REVIEW, resp.getStatus());
        assertNull(resp.getApprovedBy());
        assertNotNull(resp.getValidationReport());
        assertEquals(7, resp.getValidationReport().getTotalDays());
        assertEquals("RULE_BASED", resp.getValidationReport().getPrimarySource());
        assertNotNull(resp.getValidationReport().getFallbackReason());
        verify(aiMealService, never()).generateMealPlan(any());
    }

    @Test
    void generatePlan_WhenAiThrowsException_FallsBackToRuleBasedNeverFails() {
        AIProviderConfig enabledConfig = new AIProviderConfig();
        enabledConfig.setEnabled(true);
        enabledConfig.setApiKey("sk-test-key");
        enabledConfig.setProvider("openai");

        DietPlanService service = buildService(enabledConfig);
        stubCommonPersistence();

        PatientProfile profile = PatientProfile.builder()
            .dateOfBirth(LocalDate.of(1994, 5, 10))
            .weightKg(64.0)
            .heightCm(165.0)
            .gender(Gender.FEMALE)
            .activityLevel(ActivityLevel.LIGHTLY_ACTIVE)
            .dietaryPreference("VEGETARIAN")
            .build();
        when(patientRepo.findByUserId(10L)).thenReturn(Optional.of(profile));
        when(aiMealService.generateMealPlan(any())).thenThrow(new AIProviderException("Timeout contacting OpenAI"));

        DietPlanResponse resp = service.generatePlan(10L, 10L, 5, LocalDate.of(2026, 12, 1), true);

        assertNotNull(resp);
        assertEquals(GenerationSource.RULE_BASED, resp.getGenerationSource());
        assertEquals(DietPlanStatus.PENDING_REVIEW, resp.getStatus());
        assertNotNull(resp.getValidationReport());
        assertTrue(resp.getValidationReport().getFallbackReason().contains("AI generation failed"));
        assertEquals(5, resp.getValidationReport().getPassedDays());
    }

    @Test
    void generatePlan_AiDayFailsValidationThreeTimes_ReplacedWithRuleBasedMeals() {
        AIProviderConfig enabledConfig = new AIProviderConfig();
        enabledConfig.setEnabled(true);
        enabledConfig.setApiKey("sk-test-key");

        DietPlanService service = buildService(enabledConfig);
        stubCommonPersistence();

        PatientProfile profile = PatientProfile.builder()
            .dateOfBirth(LocalDate.of(1994, 5, 10))
            .weightKg(68.0)
            .heightCm(170.0)
            .gender(Gender.MALE)
            .activityLevel(ActivityLevel.LIGHTLY_ACTIVE)
            .dietaryPreference("VEGETARIAN")
            .allergies("peanuts")
            .build();
        when(patientRepo.findByUserId(10L)).thenReturn(Optional.of(profile));

        LocalDate day1 = LocalDate.of(2026, 12, 1);
        // Generate a valid rule-based day for comparison/template, then inject peanut into AI day
        GeneratedDay badAiDay = new GeneratedDay(
            day1.toString(),
            "Maharashtrian",
            List.of(new GeneratedMeal(
                "BREAKFAST",
                "Peanut Poha",
                "08:30 AM",
                "Cook poha with roasted peanuts",
                List.of(new GeneratedItem("Vegetable Poha (Flattened Rice with Peanuts & Mustard)", 150.0, "1 bowl", "", List.of()))
            ))
        );

        when(aiMealService.generateMealPlan(any()))
            .thenReturn(new GeneratedPlanPayload("AI rationale", List.of(badAiDay)));

        DietPlanResponse resp = service.generatePlan(10L, 10L, 1, day1, true);

        // Initial call (1) + 3 retries (3) = 4 invocations before rule-based replacement
        verify(aiMealService, times(4)).generateMealPlan(any());
        PlanValidationReport report = resp.getValidationReport();
        assertNotNull(report);
        assertEquals(1, report.getRuleBasedFallbackDays());
        assertEquals("REPLACED_WITH_RULE_BASED", report.getDayReports().get(0).getStatus());
        assertEquals(3, report.getDayReports().get(0).getRegenerationAttempts());
        assertFalse(report.getDayReports().get(0).getViolationsResolved().isEmpty());
        assertEquals(GenerationSource.RULE_BASED, resp.getGenerationSource());
    }

    @Test
    void validator_EnforcesConditionRules_AndNoRepeatWindow() {
        PatientMealContext ckdContext = PatientMealContext.builder()
            .patientId(1L)
            .dietaryPreference("VEGETARIAN")
            .allergies(List.of())
            .healthConditions(List.of("CKD Stage 3", "Hypertension", "Type 2 Diabetes"))
            .targetCalories(1800)
            .targetProteinG(55)
            .targetCarbsG(230)
            .targetFatG(50)
            .targetFiberG(32)
            .build();

        // Day with spinach (CKD restricted) + jaggery (diabetes restricted) + low calories
        GeneratedDay badConditionDay = new GeneratedDay(
            "2026-12-01",
            "North Indian",
            List.of(new GeneratedMeal(
                "LUNCH",
                "Palak Paneer with Sweet Jaggery Roti",
                "01:30 PM",
                "Cook spinach with paneer and jaggery",
                List.of(new GeneratedItem("Palak Paneer (Spinach Gravy with Indian Cottage Cheese)", 150.0, "1 bowl", "", List.of()))
            ))
        );

        var outcome = validator.validateDay(badConditionDay, ckdContext, Set.of(), allergenSafetyService.parsePatientAllergies(""));
        assertFalse(outcome.isValid());
        assertTrue(outcome.getViolations().stream().anyMatch(v -> v.contains("CKD_RULE_VIOLATION")));
        assertTrue(outcome.getViolations().stream().anyMatch(v -> v.contains("DIABETES_RULE_VIOLATION")));
        assertTrue(outcome.getViolations().stream().anyMatch(v -> v.contains("CALORIE_OUT_OF_TOLERANCE")));

        // Now verify RuleBasedMealPlanGenerator generates 7 days that pass all rules and never repeat within window
        ckdContext.setTargetDates(List.of(
            LocalDate.of(2026, 12, 1),
            LocalDate.of(2026, 12, 2),
            LocalDate.of(2026, 12, 3),
            LocalDate.of(2026, 12, 4)
        ));
        GeneratedPlanPayload rulePlan = ruleBasedGenerator.generatePlan(ckdContext, 3);
        assertEquals(4, rulePlan.getDays().size());
        Deque<Set<String>> window = new ArrayDeque<>();
        for (GeneratedDay day : rulePlan.getDays()) {
            Set<String> recent = new HashSet<>();
            window.forEach(recent::addAll);
            var dayOutcome = validator.validateDay(day, ckdContext, recent, allergenSafetyService.parsePatientAllergies(""));
            assertTrue(dayOutcome.isValid(), "Rule-based day failed validation: " + dayOutcome.getViolations());
            window.addLast(dayOutcome.getMainDishNamesLower());
            while (window.size() > 3) window.removeFirst();
        }
    }

    @Test
    void generateRuleBasedPlan_DirectlyInvoked_UsesCatalogWithoutCallingAi() {
        AIProviderConfig enabledConfig = new AIProviderConfig();
        enabledConfig.setEnabled(true);
        enabledConfig.setApiKey("sk-test-key");

        DietPlanService service = buildService(enabledConfig);
        stubCommonPersistence();

        PatientProfile profile = PatientProfile.builder()
            .dateOfBirth(LocalDate.of(1994, 5, 10))
            .weightKg(72.0)
            .heightCm(175.0)
            .gender(Gender.MALE)
            .activityLevel(ActivityLevel.MODERATELY_ACTIVE)
            .dietaryPreference("NON_VEGETARIAN")
            .build();
        when(patientRepo.findByUserId(10L)).thenReturn(Optional.of(profile));
        when(conditionRepo.findByPatientUserIdAndActiveTrue(10L)).thenReturn(
            List.of(PatientCondition.builder().patientUserId(10L).conditionName("Hypertension").active(true).build())
        );

        DietPlanResponse resp = service.generateRuleBasedPlan(10L, 10L, 10, LocalDate.of(2026, 12, 1));

        verify(aiMealService, never()).generateMealPlan(any());
        assertEquals(GenerationSource.RULE_BASED, resp.getGenerationSource());
        assertEquals("rule-based-catalog", resp.getGenerationProvider());
        assertEquals(DietPlanStatus.PENDING_REVIEW, resp.getStatus());
        assertNotNull(resp.getValidationReport());
        assertTrue(resp.getValidationReport().getDetectedConditions().contains("HYPERTENSION"));
        assertEquals(10, resp.getValidationReport().getTotalDays());
    }

    @Test
    void generateAiPlanStrict_WhenAiUnconfigured_ThrowsClearErrorWithoutRuleBasedSwap() {
        AIProviderConfig disabledConfig = new AIProviderConfig();
        disabledConfig.setEnabled(false);
        disabledConfig.setApiKey("");
        DietPlanService service = buildService(disabledConfig);

        PatientProfile completeProfile = PatientProfile.builder()
            .dateOfBirth(LocalDate.of(1993, 4, 15))
            .weightKg(62.0)
            .heightCm(164.0)
            .gender(Gender.FEMALE)
            .activityLevel(ActivityLevel.MODERATELY_ACTIVE)
            .dietaryPreference("VEGETARIAN")
            .build();
        when(patientRepo.findByUserId(10L)).thenReturn(Optional.of(completeProfile));

        AIProviderException ex = assertThrows(
            AIProviderException.class,
            () -> service.generateAiPlanStrict(10L, 10L, 30, LocalDate.of(2026, 12, 1))
        );
        assertTrue(ex.getMessage().contains("OPENAI_API_KEY") || ex.getMessage().contains("AI provider"));
        verify(planRepo, never()).save(any());
    }

    @Test
    void generateAiPlanStrict_WhenCriticalProfileFieldsMissing_BlocksGeneration() {
        AIProviderConfig enabledConfig = new AIProviderConfig();
        enabledConfig.setEnabled(true);
        enabledConfig.setApiKey("sk-test-key");
        DietPlanService service = buildService(enabledConfig);

        PatientProfile incomplete = PatientProfile.builder()
            .weightKg(62.0)
            .gender(Gender.FEMALE)
            .build(); // Missing Date of Birth, Height, Physical Activity Level, Dietary Preference
        when(patientRepo.findByUserId(10L)).thenReturn(Optional.of(incomplete));

        BadRequestException ex = assertThrows(
            BadRequestException.class,
            () -> service.generateAiPlanStrict(10L, 10L, 30, LocalDate.of(2026, 12, 1))
        );
        assertTrue(ex.getMessage().contains("Date of Birth"));
        assertTrue(ex.getMessage().contains("Height"));
        verify(aiMealService, never()).generateSingleBatch(any());
        verify(planRepo, never()).save(any());
    }

    @Test
    void generateAiPlanStrict_30DayBatchedPartialFailure_Preserves15DaysAndResumesAll30Days() {
        AIProviderConfig enabledConfig = new AIProviderConfig();
        enabledConfig.setEnabled(true);
        enabledConfig.setApiKey("sk-test-key");
        enabledConfig.setProvider("openai");
        enabledConfig.setModel("gpt-4o-mini");

        DietPlanService service = buildService(enabledConfig);

        PatientProfile profile = PatientProfile.builder()
            .dateOfBirth(LocalDate.of(1992, 8, 20))
            .weightKg(68.0)
            .heightCm(170.0)
            .gender(Gender.MALE)
            .activityLevel(ActivityLevel.MODERATELY_ACTIVE)
            .dietaryPreference("VEGETARIAN")
            .build();
        when(patientRepo.findByUserId(10L)).thenReturn(Optional.of(profile));
        when(labReportRepo.findByPatientUserIdOrderByReportDateDesc(10L)).thenReturn(Collections.emptyList());
        when(planRepo.findByPatientUserIdAndStatusIn(any(), any())).thenReturn(Collections.emptyList());

        Map<Long, DietPlan> savedPlans = new HashMap<>();
        List<DietPlanMeal> savedMeals = new ArrayList<>();
        List<MealItem> savedItems = new ArrayList<>();
        AtomicLong mealIdSeq = new AtomicLong(1L);

        when(planRepo.save(any(DietPlan.class))).thenAnswer(inv -> {
            DietPlan p = inv.getArgument(0);
            if (p.getId() == null) p.setId(777L);
            savedPlans.put(p.getId(), p);
            return p;
        });
        when(planRepo.findById(777L)).thenAnswer(inv -> Optional.ofNullable(savedPlans.get(777L)));
        when(mealRepo.save(any(DietPlanMeal.class))).thenAnswer(inv -> {
            DietPlanMeal m = inv.getArgument(0);
            if (m.getId() == null) m.setId(mealIdSeq.getAndIncrement());
            savedMeals.removeIf(existing -> Objects.equals(existing.getId(), m.getId()));
            savedMeals.add(m);
            return m;
        });
        when(mealRepo.findByDietPlanIdOrderByPlanDateAscSortOrderAsc(777L)).thenAnswer(inv ->
            savedMeals.stream()
                .sorted(Comparator.comparing(DietPlanMeal::getPlanDate).thenComparing(DietPlanMeal::getSortOrder))
                .toList()
        );
        when(mealRepo.findByDietPlanIdAndPlanDateOrderBySortOrder(eq(777L), any(LocalDate.class))).thenAnswer(inv -> {
            LocalDate d = inv.getArgument(1);
            return savedMeals.stream().filter(m -> Objects.equals(m.getPlanDate(), d)).toList();
        });
        when(itemRepo.save(any(MealItem.class))).thenAnswer(inv -> {
            MealItem it = inv.getArgument(0);
            savedItems.add(it);
            return it;
        });

        LocalDate start = LocalDate.of(2026, 12, 1);
        List<LocalDate> allDates = new ArrayList<>();
        for (int i = 0; i < 30; i++) allDates.add(start.plusDays(i));

        Map<String, GeneratedDay> templateByDate = new LinkedHashMap<>();

        when(aiMealService.copyContextWithDates(any(), any(), any())).thenAnswer(inv -> {
            PatientMealContext base = inv.getArgument(0);
            List<LocalDate> subset = inv.getArgument(1);
            if (templateByDate.isEmpty()) {
                PatientMealContext fullCtx = PatientMealContext.builder()
                    .patientId(base.getPatientId())
                    .dietaryPreference(base.getDietaryPreference())
                    .allergies(base.getAllergies())
                    .healthConditions(base.getHealthConditions())
                    .targetCalories(base.getTargetCalories())
                    .targetProteinG(base.getTargetProteinG())
                    .targetCarbsG(base.getTargetCarbsG())
                    .targetFatG(base.getTargetFatG())
                    .targetFiberG(base.getTargetFiberG())
                    .targetDates(allDates)
                    .build();
                GeneratedPlanPayload masterTemplate = ruleBasedGenerator.generatePlan(fullCtx, 3);
                masterTemplate.getDays().forEach(d -> templateByDate.put(d.getDate(), d));
            }
            return PatientMealContext.builder()
                .patientId(base.getPatientId())
                .dietaryPreference(base.getDietaryPreference())
                .allergies(base.getAllergies())
                .healthConditions(base.getHealthConditions())
                .targetCalories(base.getTargetCalories())
                .targetProteinG(base.getTargetProteinG())
                .targetCarbsG(base.getTargetCarbsG())
                .targetFatG(base.getTargetFatG())
                .targetFiberG(base.getTargetFiberG())
                .targetDates(subset)
                .build();
        });

        when(aiMealService.generateSingleBatch(any())).thenAnswer(inv -> {
            PatientMealContext batchCtx = inv.getArgument(0);
            // Simulate failure starting from batch 6 (2026-12-16 onwards) after 15 days / 5 batches saved
            if (!batchCtx.getTargetDates().isEmpty()
                    && !batchCtx.getTargetDates().get(0).isBefore(LocalDate.of(2026, 12, 16))) {
                throw new AIProviderException("OpenAI connection reset at date " + batchCtx.getTargetDates().get(0));
            }
            List<GeneratedDay> days = batchCtx.getTargetDates().stream()
                .map(d -> templateByDate.get(d.toString()))
                .filter(Objects::nonNull)
                .toList();
            return new GeneratedPlanPayload("Strict AI clinical rationale", days);
        });

        DietPlanResponse partialResp = service.generateAiPlanStrict(10L, 10L, 30, start);
        assertEquals("PARTIALLY_GENERATED", partialResp.getBatchStatus());
        assertEquals(15, partialResp.getDaysGenerated());
        assertEquals(30, partialResp.getTotalDays());
        assertEquals(GenerationSource.AI, partialResp.getGenerationSource());
        assertNotNull(partialResp.getFailedDates());
        assertTrue(partialResp.getFailedDates().contains("2026-12-16"));

        long savedDistinctBeforeResume = savedMeals.stream().map(DietPlanMeal::getPlanDate).distinct().count();
        assertEquals(15, savedDistinctBeforeResume);

        // Now resume generation: remaining batches return valid days without duplicating Days 1-15
        doAnswer(inv -> {
            PatientMealContext batchCtx = inv.getArgument(0);
            List<GeneratedDay> days = batchCtx.getTargetDates().stream()
                .map(d -> templateByDate.get(d.toString()))
                .filter(Objects::nonNull)
                .toList();
            return new GeneratedPlanPayload("Resumed AI clinical rationale", days);
        }).when(aiMealService).generateSingleBatch(any());

        DietPlanResponse completedResp = service.resumePlanGeneration(777L, 10L);
        assertEquals("COMPLETED", completedResp.getBatchStatus());
        assertEquals(30, completedResp.getDaysGenerated());
        assertEquals(30, completedResp.getTotalDays());
        assertNull(completedResp.getFailedDates());

        long savedDistinctAfterResume = savedMeals.stream().map(DietPlanMeal::getPlanDate).distinct().count();
        assertEquals(30, savedDistinctAfterResume);
    }

    @Test
    void generateAiPlanStrict_UnmatchedFoodItem_FlagsUnmatchedWithNullNumericalMacros() {
        AIProviderConfig enabledConfig = new AIProviderConfig();
        enabledConfig.setEnabled(true);
        enabledConfig.setApiKey("sk-test-key");
        DietPlanService service = buildService(enabledConfig);
        when(labReportRepo.findByPatientUserIdOrderByReportDateDesc(any())).thenReturn(Collections.emptyList());
        when(planRepo.findByPatientUserIdAndStatusIn(any(), any())).thenReturn(Collections.emptyList());
        when(itemRepo.save(any(MealItem.class))).thenAnswer(inv -> inv.getArgument(0));
        java.util.concurrent.atomic.AtomicReference<DietPlan> planHolder = new java.util.concurrent.atomic.AtomicReference<>();
        List<DietPlanMeal> savedDayMeals = new ArrayList<>();
        when(planRepo.save(any(DietPlan.class))).thenAnswer(inv -> {
            DietPlan p = inv.getArgument(0);
            if (p.getId() == null) p.setId(500L);
            planHolder.set(p);
            return p;
        });
        when(planRepo.findById(500L)).thenAnswer(inv -> Optional.ofNullable(planHolder.get()));
        when(mealRepo.save(any(DietPlanMeal.class))).thenAnswer(inv -> {
            DietPlanMeal m = inv.getArgument(0);
            if (m.getId() == null) m.setId(savedDayMeals.size() + 1L);
            savedDayMeals.add(m);
            return m;
        });
        when(mealRepo.findByDietPlanIdOrderByPlanDateAscSortOrderAsc(500L)).thenAnswer(inv -> savedDayMeals);

        PatientProfile profile = PatientProfile.builder()
            .dateOfBirth(LocalDate.of(1995, 1, 12))
            .weightKg(65.0)
            .heightCm(168.0)
            .gender(Gender.FEMALE)
            .activityLevel(ActivityLevel.MODERATELY_ACTIVE)
            .dietaryPreference("VEGETARIAN")
            .build();
        when(patientRepo.findByUserId(10L)).thenReturn(Optional.of(profile));

        LocalDate day1 = LocalDate.of(2026, 12, 1);
        when(aiMealService.copyContextWithDates(any(), any(), any())).thenAnswer(inv -> {
            PatientMealContext base = inv.getArgument(0);
            List<LocalDate> subset = inv.getArgument(1);
            return PatientMealContext.builder()
                .patientId(base.getPatientId()).dietaryPreference(base.getDietaryPreference())
                .allergies(base.getAllergies()).healthConditions(base.getHealthConditions())
                .targetCalories(base.getTargetCalories()).targetProteinG(base.getTargetProteinG())
                .targetCarbsG(base.getTargetCarbsG()).targetFatG(base.getTargetFatG())
                .targetFiberG(base.getTargetFiberG()).targetDates(subset).build();
        });
        when(aiMealService.generateSingleBatch(any())).thenAnswer(inv -> {
            PatientMealContext batchCtx = inv.getArgument(0);
            GeneratedDay validTemplate = ruleBasedGenerator.generatePlan(batchCtx, 1).getDays().get(0);
            List<GeneratedMeal> modifiedMeals = new ArrayList<>(validTemplate.getMeals());
            GeneratedMeal first = modifiedMeals.get(0);
            List<GeneratedItem> itemsWithUnknown = new ArrayList<>(first.getItems());
            itemsWithUnknown.add(new GeneratedItem("Exotic Moonberry Seaweed Elixir", 50.0, "1 small glass", "Unmapped", List.of()));
            modifiedMeals.set(0, new GeneratedMeal(
                first.getMealType(), first.getMealName(), first.getScheduledTime(), first.getCookingInstructions(),
                380.0, "High fiber digestive start", itemsWithUnknown
            ));
            GeneratedDay aiDayWithUnmatched = new GeneratedDay(day1.toString(), "Balanced", modifiedMeals);
            return new GeneratedPlanPayload("AI rationale", List.of(aiDayWithUnmatched));
        });

        ArgumentCaptor<MealItem> itemCaptor = ArgumentCaptor.forClass(MealItem.class);
        DietPlanResponse resp = service.generateAiPlanStrict(10L, 10L, 1, day1);

        assertEquals("COMPLETED", resp.getBatchStatus());
        verify(itemRepo, atLeastOnce()).save(itemCaptor.capture());
        MealItem unmatchedSaved = itemCaptor.getAllValues().stream()
            .filter(i -> "Exotic Moonberry Seaweed Elixir".equals(i.getFoodName()))
            .findFirst()
            .orElseThrow();
        assertTrue(unmatchedSaved.isUnmatchedIngredient());
        assertNull(unmatchedSaved.getCalories());
        assertNull(unmatchedSaved.getProteinG());
        assertNull(unmatchedSaved.getCarbsG());
    }
}
