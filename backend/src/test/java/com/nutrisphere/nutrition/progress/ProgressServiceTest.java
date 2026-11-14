package com.nutrisphere.nutrition.progress;

import com.nutrisphere.common.enums.ActivityLevel;
import com.nutrisphere.common.enums.Gender;
import com.nutrisphere.user.Role;
import com.nutrisphere.nutrition.dietplan.*;
import com.nutrisphere.nutrition.hydration.WaterLog;
import com.nutrisphere.nutrition.hydration.WaterLogRepository;
import com.nutrisphere.nutrition.logging.FoodLog;
import com.nutrisphere.nutrition.logging.FoodLogRepository;
import com.nutrisphere.nutrition.progress.dto.*;
import com.nutrisphere.nutrition.requirements.NutritionRequirement;
import com.nutrisphere.nutrition.requirements.RequirementRepository;
import com.nutrisphere.patient.PatientProfile;
import com.nutrisphere.patient.PatientRepository;
import com.nutrisphere.user.User;
import com.nutrisphere.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProgressServiceTest {

    @Mock
    private MeasurementRepository measurementRepo;
    @Mock
    private ProgressRepository progressRepo;
    @Mock
    private DietPlanRepository planRepo;
    @Mock
    private DietPlanMealRepository mealRepo;
    @Mock
    private MealItemRepository mealItemRepo;
    @Mock
    private FoodLogRepository foodLogRepo;
    @Mock
    private WaterLogRepository waterLogRepo;
    @Mock
    private PatientRepository patientProfileRepo;
    @Mock
    private RequirementRepository requirementRepo;
    @Mock
    private UserRepository userRepo;
    @Mock
    private com.nutrisphere.nutrition.dietplan.DailyMealReviewRepository dailyReviewRepo;

    private ProgressService service;

    @BeforeEach
    void setUp() {
        service = new ProgressService(
                measurementRepo,
                progressRepo,
                planRepo,
                mealRepo,
                mealItemRepo,
                foodLogRepo,
                waterLogRepo,
                patientProfileRepo,
                requirementRepo,
                userRepo,
                dailyReviewRepo
        );
    }

    @Test
    void recordMeasurement_CalculatesBmiAndSaves() {
        MeasurementRequest req = new MeasurementRequest();
        req.setPatientUserId(10L);
        req.setWeightKg(80.0);
        req.setHeightCm(180.0);
        req.setMeasurementDate(LocalDate.now());

        when(measurementRepo.save(any(PatientMeasurement.class))).thenAnswer(invocation -> {
            PatientMeasurement pm = invocation.getArgument(0);
            pm.setId(100L);
            return pm;
        });

        MeasurementResponse res = service.recordMeasurement(5L, req);

        assertNotNull(res);
        assertEquals(100L, res.getId());
        // 80 / (1.8 * 1.8) = 24.69 -> 24.7
        assertEquals(24.7, res.getBmi());
        assertEquals(80.0, res.getWeightKg());
    }

    @Test
    void updateMeasurement_UpdatesFieldsAndRecalculatesBmi() {
        PatientMeasurement pm = PatientMeasurement.builder()
                .patientUserId(10L)
                .weightKg(75.0)
                .heightCm(175.0)
                .measurementDate(LocalDate.now().minusDays(2))
                .build();
        pm.setId(200L);

        User patientUser = User.builder().role(Role.PATIENT).build();
        patientUser.setId(10L);

        when(measurementRepo.findById(200L)).thenReturn(Optional.of(pm));
        when(userRepo.findById(10L)).thenReturn(Optional.of(patientUser));
        when(measurementRepo.save(any(PatientMeasurement.class))).thenAnswer(i -> i.getArgument(0));

        MeasurementRequest req = new MeasurementRequest();
        req.setWeightKg(72.0);
        req.setNotes("Updated weigh-in");

        MeasurementResponse updated = service.updateMeasurement(200L, 10L, req);

        assertNotNull(updated);
        assertEquals(72.0, updated.getWeightKg());
        assertEquals("Updated weigh-in", updated.getNotes());
        // 72 / (1.75 * 1.75) = 23.51 -> 23.5
        assertEquals(23.5, updated.getBmi());
    }

    @Test
    void deleteMeasurement_AuthorizedPatient_Success() {
        PatientMeasurement pm = PatientMeasurement.builder()
                .patientUserId(10L)
                .weightKg(75.0)
                .build();
        pm.setId(300L);

        User patientUser = User.builder().role(Role.PATIENT).build();
        patientUser.setId(10L);

        when(measurementRepo.findById(300L)).thenReturn(Optional.of(pm));
        when(userRepo.findById(10L)).thenReturn(Optional.of(patientUser));

        assertDoesNotThrow(() -> service.deleteMeasurement(300L, 10L));
        verify(measurementRepo, times(1)).delete(pm);
    }

    @Test
    void getMeasurements_ReturnsList() {
        PatientMeasurement pm = PatientMeasurement.builder()
                .patientUserId(10L)
                .weightKg(75.0)
                .build();
        pm.setId(1L);

        when(measurementRepo.findByPatientUserIdOrderByMeasurementDateDesc(10L)).thenReturn(List.of(pm));

        List<MeasurementResponse> list = service.getMeasurements(10L);
        assertEquals(1, list.size());
        assertEquals(75.0, list.get(0).getWeightKg());
    }

    @Test
    void getProgress_ReturnsList() {
        ProgressRecord pr = ProgressRecord.builder()
                .patientUserId(10L)
                .adherencePercent(85.0)
                .build();
        pr.setId(1L);

        when(progressRepo.findByPatientUserIdOrderByRecordDateDesc(10L)).thenReturn(List.of(pr));

        List<ProgressResponse> list = service.getProgress(10L);
        assertEquals(1, list.size());
        assertEquals(85.0, list.get(0).getAdherencePercent());
    }

    @Test
    void getAnalytics_CalculatesFullDataDrivenDashboard() {
        LocalDate start = LocalDate.now().minusDays(6);
        LocalDate end = LocalDate.now();

        PatientProfile profile = PatientProfile.builder()
                .weightKg(70.0)
                .heightCm(172.0)
                .gender(Gender.FEMALE)
                .activityLevel(ActivityLevel.MODERATELY_ACTIVE)
                .exerciseType("Aerobics")
                .exerciseFrequencyDuration("4 days/week, 45 mins")
                .targetWeightKg(65.0)
                .targetDailyCalories(1800.0)
                .targetDailyWaterMl(2400.0)
                .build();

        DietPlan plan = DietPlan.builder()
                .patientUserId(10L)
                .targetCalories(1850.0)
                .targetProteinG(80.0)
                .targetCarbsG(220.0)
                .targetFatG(50.0)
                .targetFiberG(32.0)
                .targetWaterMl(2500.0)
                .status(DietPlanStatus.APPROVED)
                .build();
        plan.setId(50L);

        when(patientProfileRepo.findByUserId(10L)).thenReturn(Optional.of(profile));
        when(requirementRepo.findFirstByPatientUserIdAndActiveTrue(10L)).thenReturn(Optional.empty());
        when(planRepo.findByPatientUserIdAndStatus(10L, DietPlanStatus.APPROVED)).thenReturn(Optional.of(plan));

        DietPlanMeal meal1 = DietPlanMeal.builder()
                .dietPlan(plan)
                .planDate(end)
                .mealType("BREAKFAST")
                .mealName("Ragi Idli with Sambar")
                .trackingStatus("COMPLETED")
                .eaten(true)
                .build();
        meal1.setId(101L);

        DietPlanMeal meal2 = DietPlanMeal.builder()
                .dietPlan(plan)
                .planDate(end)
                .mealType("LUNCH")
                .mealName("Brown Rice and Palak Paneer")
                .trackingStatus("COMPLETED")
                .eaten(true)
                .build();
        meal2.setId(102L);

        when(mealRepo.findByDietPlanIdAndPlanDateBetweenOrderByPlanDateAscSortOrderAsc(50L, start, end))
                .thenReturn(List.of(meal1, meal2));

        MealItem item1 = MealItem.builder()
                .dietPlanMeal(meal1)
                .foodName("Ragi Idli")
                .calories(350.0)
                .proteinG(12.0)
                .carbsG(60.0)
                .fatG(5.0)
                .fiberG(8.0)
                .build();

        MealItem item2 = MealItem.builder()
                .dietPlanMeal(meal2)
                .foodName("Palak Paneer with Brown Rice")
                .calories(550.0)
                .proteinG(25.0)
                .carbsG(65.0)
                .fatG(18.0)
                .fiberG(9.0)
                .build();

        when(mealItemRepo.findByDietPlanMealIdIn(List.of(101L, 102L))).thenReturn(List.of(item1, item2));

        WaterLog wLog = WaterLog.builder()
                .patientUserId(10L)
                .logDate(end)
                .amountMl(1200.0)
                .build();
        when(waterLogRepo.findByPatientUserIdAndLogDateBetweenOrderByLogDateAscLogTimeAsc(10L, start, end))
                .thenReturn(List.of(wLog));

        when(foodLogRepo.findByPatientUserIdAndLogDateBetweenOrderByLogDateAscLogTimeAsc(10L, start, end))
                .thenReturn(List.of());

        PatientMeasurement pm1 = PatientMeasurement.builder()
                .patientUserId(10L)
                .measurementDate(end)
                .weightKg(68.5)
                .build();
        pm1.setId(1L);
        when(measurementRepo.findByPatientUserIdOrderByMeasurementDateDesc(10L)).thenReturn(List.of(pm1));

        // When
        ProgressAnalyticsResponse res = service.getAnalytics(10L, start, end);

        // Then
        assertNotNull(res);
        assertEquals(7, res.getPeriodDays());
        assertEquals(68.5, res.getLatestWeightKg());
        assertEquals(65.0, res.getTargetWeightKg()); // Clinician prescribed
        assertNotNull(res.getActivitySummary());
        assertTrue(res.getActivitySummary().contains("Moderately active"));
        assertEquals(7, res.getDailyTrends().size());

        // Overview stats
        assertNotNull(res.getAdherence());
        assertEquals(2, res.getAdherence().getTotalScheduled());
        assertEquals(2, res.getAdherence().getTotalEaten());
        assertEquals(100.0, res.getAdherence().getOverallAdherencePercent());

        // Macro distribution
        assertNotNull(res.getMacroDistribution());
        assertTrue(res.getMacroDistribution().getProteinCaloriePercent() > 0);
        assertTrue(res.getMacroDistribution().getCarbsCaloriePercent() > 0);
        assertTrue(res.getMacroDistribution().getFatCaloriePercent() > 0);

        // Micronutrients
        assertNotNull(res.getMicronutrients());
        assertEquals(29.0, res.getMicronutrients().getTargetIronMg()); // Female ICMR RDA
        assertEquals(1000.0, res.getMicronutrients().getTargetCalciumMg());
    }
}
