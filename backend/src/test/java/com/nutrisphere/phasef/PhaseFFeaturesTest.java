package com.nutrisphere.phasef;

import com.nutrisphere.admin.PlatformConfigRepository;
import com.nutrisphere.assignment.DietitianPatient;
import com.nutrisphere.assignment.DietitianPatientRepository;
import com.nutrisphere.audit.AuditService;
import com.nutrisphere.auth.LoginRequest;
import com.nutrisphere.auth.TokenResponse;
import com.nutrisphere.auth.TotpService;
import com.nutrisphere.common.enums.Status;
import com.nutrisphere.exception.ForbiddenException;
import com.nutrisphere.medical.laboratory.LaboratoryReportRepository;
import com.nutrisphere.medical.laboratory.LaboratoryValueRepository;
import com.nutrisphere.notification.EmailService;
import com.nutrisphere.notification.NotificationService;
import com.nutrisphere.notification.NotificationType;
import com.nutrisphere.notification.ReminderAndReassessmentScheduler;
import com.nutrisphere.nutrition.dietplan.DietPlan;
import com.nutrisphere.nutrition.dietplan.DietPlanGroceryAndPdfService;
import com.nutrisphere.nutrition.dietplan.DietPlanMeal;
import com.nutrisphere.nutrition.dietplan.DietPlanMealRepository;
import com.nutrisphere.nutrition.dietplan.DietPlanRepository;
import com.nutrisphere.nutrition.dietplan.DietPlanStatus;
import com.nutrisphere.nutrition.dietplan.GenerationSource;
import com.nutrisphere.nutrition.dietplan.dto.DietPlanMealResponse;
import com.nutrisphere.nutrition.dietplan.dto.DietPlanResponse;
import com.nutrisphere.nutrition.dietplan.dto.MealItemResponse;
import com.nutrisphere.nutrition.food.UserFavoriteFoodRepository;
import com.nutrisphere.nutrition.hydration.WaterLogRepository;
import com.nutrisphere.nutrition.logging.FoodLog;
import com.nutrisphere.nutrition.logging.FoodLogRepository;
import com.nutrisphere.nutrition.logging.FoodLogService;
import com.nutrisphere.nutrition.progress.MeasurementRepository;
import com.nutrisphere.nutrition.progress.PatientMeasurement;
import com.nutrisphere.nutrition.progress.ProgressRepository;
import com.nutrisphere.patient.PatientProfile;
import com.nutrisphere.patient.PatientRepository;
import com.nutrisphere.privacy.PrivacyConsentService;
import com.nutrisphere.privacy.UserConsent;
import com.nutrisphere.privacy.UserConsentRepository;
import com.nutrisphere.user.Role;
import com.nutrisphere.user.User;
import com.nutrisphere.user.UserRepository;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class PhaseFFeaturesTest {

    @Test
    void totpServiceGeneratesValidSixDigitCodesAndRejectsTamperedCodes() {
        TotpService totp = new TotpService();
        String secret = totp.generateSecret();
        assertNotNull(secret);
        assertTrue(secret.length() >= 16);

        String code = totp.generateCurrentCode(secret);
        assertTrue(code.matches("\\d{6}"));
        assertTrue(totp.verifyCode(secret, code));
        assertFalse(totp.verifyCode(secret, "000000"));
        assertFalse(totp.verifyCode(secret, "abc123"));
        assertTrue(totp.buildOtpAuthUri("dr@nutri.in", secret).startsWith("otpauth://totp/NutriSphere:"));
    }

    @Test
    void groceryListAggregatesAcrossDaysAndPdfExportRendersReadablePdf() throws Exception {
        MealItemResponse.IngredientDto ing1 = MealItemResponse.IngredientDto.builder().name("Oats").quantity("50 g").build();
        MealItemResponse.IngredientDto ing2 = MealItemResponse.IngredientDto.builder().name("Almonds").quantity("15 g").build();

        MealItemResponse item1 = new MealItemResponse();
        item1.setFoodName("Oats Almond Bowl");
        item1.setQuantityG(150.0);
        item1.setCalories(320.0);
        item1.setIngredients(List.of(ing1, ing2));

        DietPlanMealResponse m1 = new DietPlanMealResponse();
        m1.setPlanDate(LocalDate.of(2026, 12, 1));
        m1.setMealType("BREAKFAST");
        m1.setMealName("Morning Oats");
        m1.setScheduledTime("08:00");
        m1.setTotalCalories(320.0);
        m1.setItems(List.of(item1));

        DietPlanMealResponse m2 = new DietPlanMealResponse();
        m2.setPlanDate(LocalDate.of(2026, 12, 2));
        m2.setMealType("BREAKFAST");
        m2.setMealName("Morning Oats Day 2");
        m2.setScheduledTime("08:00");
        m2.setTotalCalories(320.0);
        m2.setItems(List.of(item1));

        DietPlanResponse plan = new DietPlanResponse();
        plan.setId(42L);
        plan.setTitle("Balanced Cardiac Plan");
        plan.setPatientName("Ravi Kumar");
        plan.setStatus(DietPlanStatus.APPROVED);
        plan.setGenerationSource(GenerationSource.RULE_BASED);
        plan.setTargetCalories(1900.0);
        plan.setTargetProteinG(85.0);
        plan.setTargetCarbsG(230.0);
        plan.setTargetFatG(55.0);
        plan.setTargetFiberG(32.0);
        plan.setMeals(List.of(m1, m2));

        DietPlanGroceryAndPdfService svc = new DietPlanGroceryAndPdfService();
        Map<String, Object> grocery = svc.generateGroceryList(plan, 7);
        assertEquals(2, grocery.get("totalUniqueItems"));
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> items = (List<Map<String, Object>>) grocery.get("items");
        Map<String, Object> oatsRow = items.stream().filter(r -> "Oats".equals(r.get("name"))).findFirst().orElseThrow();
        assertEquals(100.0, ((Number) oatsRow.get("totalGrams")).doubleValue(), 0.01);

        byte[] pdfBytes = svc.exportPlanPdf(plan);
        assertTrue(pdfBytes.length > 500);
        try (PDDocument doc = PDDocument.load(pdfBytes)) {
            String text = new PDFTextStripper().getText(doc);
            assertTrue(text.contains("Balanced Cardiac Plan"));
            assertTrue(text.contains("Ravi Kumar"));
            assertTrue(text.contains("Morning Oats"));
        }
    }

    @Test
    void privacyConsentBlocksUnauthorizedDoctorLabViewAndSupportsDpdpExportAndErasure() {
        UserConsentRepository consentRepo = mock(UserConsentRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        PatientRepository patientRepo = mock(PatientRepository.class);
        LaboratoryReportRepository labReportRepo = mock(LaboratoryReportRepository.class);
        LaboratoryValueRepository labValueRepo = mock(LaboratoryValueRepository.class);
        FoodLogRepository foodLogRepo = mock(FoodLogRepository.class);
        WaterLogRepository waterLogRepo = mock(WaterLogRepository.class);
        ProgressRepository progressRepo = mock(ProgressRepository.class);
        MeasurementRepository measurementRepo = mock(MeasurementRepository.class);
        DietPlanRepository dietPlanRepo = mock(DietPlanRepository.class);
        UserFavoriteFoodRepository favRepo = mock(UserFavoriteFoodRepository.class);
        AuditService auditService = mock(AuditService.class);

        when(consentRepo.findByUserId(10L)).thenReturn(Optional.of(
            UserConsent.builder().userId(10L).shareLabsWithDoctor(false).shareLabsWithDietitian(true).build()
        ));

        User patient = User.builder().email("pat@nutri.in").firstName("Meera").lastName("Rao").role(Role.PATIENT).status(Status.ACTIVE).build();
        patient.setId(10L);
        when(userRepo.findById(10L)).thenReturn(Optional.of(patient));
        when(patientRepo.findByUserId(10L)).thenReturn(Optional.empty());
        when(labReportRepo.findByPatientUserIdOrderByReportDateDesc(10L)).thenReturn(List.of());

        PrivacyConsentService privacyService = new PrivacyConsentService(
            consentRepo, userRepo, patientRepo, labReportRepo, labValueRepo,
            foodLogRepo, waterLogRepo, progressRepo, measurementRepo, dietPlanRepo, favRepo, auditService
        );

        assertThrows(ForbiddenException.class, () -> privacyService.assertLabShareConsent(10L, Role.DOCTOR));
        assertDoesNotThrow(() -> privacyService.assertLabShareConsent(10L, Role.DIETITIAN));

        Map<String, Object> exported = privacyService.exportPersonalData(10L);
        assertEquals("DPDP_ACT_2023_DATA_EXPORT", exported.get("standard"));
        assertNotNull(exported.get("account"));

        Map<String, Object> erased = privacyService.erasePersonalData(10L, "Patient requested DPDP erasure");
        assertEquals(true, erased.get("erased"));
        assertTrue(patient.isAnonymized());
        assertEquals("deleted+10@anonymized.nutrisphere.local", patient.getEmail());
        assertEquals(Status.SUSPENDED, patient.getStatus());
    }

    @Test
    void foodLogStreakAndSchedulerReassessmentTriggerWorkAccurately() {
        FoodLogRepository foodLogRepo = mock(FoodLogRepository.class);
        WaterLogRepository waterLogRepo = mock(WaterLogRepository.class);

        LocalDate today = LocalDate.now();
        FoodLog fToday = FoodLog.builder().patientUserId(7L).foodName("Idli Sambar").calories(280.0).logDate(today).build();
        FoodLog fYest = FoodLog.builder().patientUserId(7L).foodName("Poha").calories(250.0).logDate(today.minusDays(1)).build();
        FoodLog fDay2 = FoodLog.builder().patientUserId(7L).foodName("Dal Rice").calories(420.0).logDate(today.minusDays(2)).build();

        when(foodLogRepo.findByPatientUserIdAndLogDateBetweenOrderByLogDateAscLogTimeAsc(eq(7L), any(), any()))
            .thenReturn(List.of(fDay2, fYest, fToday));
        when(waterLogRepo.findByPatientUserIdAndLogDateBetweenOrderByLogDateAscLogTimeAsc(eq(7L), any(), any()))
            .thenReturn(List.of());

        FoodLogService logService = new FoodLogService(foodLogRepo, null, null, null, waterLogRepo, null, null, null, null);
        Map<String, Object> streak = logService.getLoggingStreaks(7L);
        assertEquals(3, streak.get("currentStreakDays"));
        assertEquals(true, streak.get("loggedToday"));
        assertEquals(3, logService.getRecentFoods(7L, 5).size());

        // Scheduler reassessment trigger on >=3% weight change
        PatientRepository patientRepo = mock(PatientRepository.class);
        DietPlanRepository planRepo = mock(DietPlanRepository.class);
        DietPlanMealRepository mealRepo = mock(DietPlanMealRepository.class);
        MeasurementRepository measurementRepo = mock(MeasurementRepository.class);
        LaboratoryReportRepository labRepo = mock(LaboratoryReportRepository.class);
        LaboratoryValueRepository labValRepo = mock(LaboratoryValueRepository.class);
        DietitianPatientRepository dpRepo = mock(DietitianPatientRepository.class);
        UserConsentRepository consentRepo = mock(UserConsentRepository.class);
        PlatformConfigRepository cfgRepo = mock(PlatformConfigRepository.class);
        NotificationService notifSvc = mock(NotificationService.class);
        EmailService emailSvc = mock(EmailService.class);

        User u = User.builder().email("p7@nutri.in").firstName("Amit").lastName("K").role(Role.PATIENT).status(Status.ACTIVE).build();
        u.setId(7L);
        PatientProfile prof = PatientProfile.builder().user(u).build();
        when(patientRepo.findByUserStatusAndUserAnonymizedFalse(Status.ACTIVE)).thenReturn(List.of(prof));
        when(cfgRepo.findById(anyString())).thenReturn(Optional.empty());
        when(planRepo.findByPatientUserIdAndStatusOrderByCreatedAtDesc(7L, DietPlanStatus.APPROVED)).thenReturn(List.of());
        when(labRepo.findByPatientUserIdOrderByReportDateDesc(7L)).thenReturn(List.of());

        PatientMeasurement w1 = PatientMeasurement.builder().patientUserId(7L).weightKg(66.0).measurementDate(today).build();
        PatientMeasurement w0 = PatientMeasurement.builder().patientUserId(7L).weightKg(70.0).measurementDate(today.minusDays(7)).build();
        when(measurementRepo.findByPatientUserIdOrderByMeasurementDateDesc(7L)).thenReturn(List.of(w1, w0));

        DietitianPatient dp = DietitianPatient.builder().dietitianUserId(22L).patientUserId(7L).active(true).build();
        when(dpRepo.findByPatientUserIdAndActiveTrue(7L)).thenReturn(List.of(dp));

        ReminderAndReassessmentScheduler scheduler = new ReminderAndReassessmentScheduler(
            patientRepo, planRepo, mealRepo, foodLogRepo, waterLogRepo, measurementRepo,
            labRepo, labValRepo, dpRepo, consentRepo, cfgRepo, notifSvc, emailSvc
        );

        int fired = scheduler.runReassessmentTriggers();
        assertEquals(1, fired);
        verify(notifSvc, times(1)).send(eq(7L), eq(NotificationType.ADHERENCE_ALERT), anyString(), contains("Weight shift"), eq("REASSESSMENT"), eq(7L));
        verify(notifSvc, times(1)).send(eq(22L), eq(NotificationType.ADHERENCE_ALERT), anyString(), contains("Weight shift"), eq("PATIENT"), eq(7L));
    }
}
