package com.nutrisphere.nutrition.dietplan;

import com.nutrisphere.exception.BadRequestException;
import com.nutrisphere.exception.ForbiddenException;
import com.nutrisphere.exception.ResourceNotFoundException;
import com.nutrisphere.medical.condition.PatientConditionRepository;
import com.nutrisphere.medical.laboratory.LaboratoryReportRepository;
import com.nutrisphere.medical.laboratory.LaboratoryValueRepository;
import com.nutrisphere.notification.NotificationService;
import com.nutrisphere.nutrition.dietplan.dto.*;
import com.nutrisphere.patient.PatientRepository;
import com.nutrisphere.user.UserRepository;
import com.nutrisphere.nutrition.safety.AllergenSafetyService;
import com.nutrisphere.user.Role;
import com.nutrisphere.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DietPlanServiceTest {

    @Mock
    private DietPlanRepository planRepo;
    @Mock
    private DietPlanMealRepository mealRepo;
    @Mock
    private MealItemRepository itemRepo;
    @Mock
    private UserRepository userRepo;
    @Mock
    private PatientRepository patientRepo;
    @Mock
    private PatientConditionRepository conditionRepo;
    @Mock
    private LaboratoryReportRepository labReportRepo;
    @Mock
    private LaboratoryValueRepository labValueRepo;
    @Mock
    private NotificationService notifService;
    @Mock
    private DietPlanStatusHistoryRepository statusHistoryRepo;
    @Mock
    private com.nutrisphere.assignment.DietitianPatientRepository dietitianPatientRepo;
    @Mock
    private com.nutrisphere.assignment.DoctorPatientRepository doctorPatientRepo;
    @Mock
    private DietPlanReviewRepository dietPlanReviewRepo;
    @Mock
    private DailyMealReviewRepository dailyReviewRepo;
    @Mock
    private DailyMealReviewHistoryRepository dailyReviewHistoryRepo;

    private AllergenSafetyService allergenSafetyService;
    private DietPlanService service;

    @BeforeEach
    void setUp() {
        allergenSafetyService = new AllergenSafetyService();
        allergenSafetyService.init();

        service = new DietPlanService(
            planRepo,
            mealRepo,
            itemRepo,
            userRepo,
            patientRepo,
            conditionRepo,
            labReportRepo,
            labValueRepo,
            notifService,
            statusHistoryRepo,
            allergenSafetyService
        );
        service.setDietitianPatientRepo(dietitianPatientRepo);
        service.setDoctorPatientRepo(doctorPatientRepo);
        service.setDietPlanReviewRepo(dietPlanReviewRepo);
        service.setDailyReviewRepo(dailyReviewRepo);
        service.setDailyReviewHistoryRepo(dailyReviewHistoryRepo);
    }

    @Test
    void createPlan_WithMeals_Success() {
        DietPlanRequest req = new DietPlanRequest();
        req.setPatientUserId(10L);
        req.setTitle("Cardio Plan");
        req.setTargetCalories(1800.0);
        req.setStatus("APPROVED"); // Should be created as SUBMITTED

        DietPlanRequest.MealItemDto mealDto = new DietPlanRequest.MealItemDto();
        mealDto.setMealType("BREAKFAST");
        mealDto.setDescription("Oatmeal & fruits");
        mealDto.setTargetCalories(400.0);
        req.setMeals(List.of(mealDto));

        DietPlan savedPlan = DietPlan.builder()
            .patientUserId(10L)
            .dietitianUserId(5L)
            .title("Cardio Plan")
            .targetCalories(1800.0)
            .status(DietPlanStatus.SUBMITTED)
            .build();
        savedPlan.setId(100L);

        DietPlanMeal savedMeal = DietPlanMeal.builder()
            .dietPlan(savedPlan)
            .mealType("BREAKFAST")
            .build();
        savedMeal.setId(200L);

        when(planRepo.save(any(DietPlan.class))).thenReturn(savedPlan);
        when(mealRepo.save(any(DietPlanMeal.class))).thenReturn(savedMeal);
        when(mealRepo.findByDietPlanIdOrderBySortOrder(100L)).thenReturn(List.of(savedMeal));

        DietPlanResponse response = service.createPlan(5L, req);

        assertNotNull(response);
        assertEquals(100L, response.getId());
        assertEquals("Cardio Plan", response.getTitle());
        assertEquals(DietPlanStatus.SUBMITTED, response.getStatus());
        verify(planRepo).save(any(DietPlan.class));
        verify(mealRepo).save(any(DietPlanMeal.class));
        verify(itemRepo).save(any(MealItem.class));
        verify(statusHistoryRepo).save(any());
    }

    @Test
    void approvePlan_Success() {
        DietPlan plan = DietPlan.builder()
            .patientUserId(10L)
            .dietitianUserId(5L)
            .title("Diet Plan")
            .status(DietPlanStatus.SUBMITTED)
            .build();
        plan.setId(50L);

        User dietitian = User.builder().role(Role.DIETITIAN).firstName("Ananya").lastName("Patel").build();
        dietitian.setId(5L);

        when(planRepo.findById(50L)).thenReturn(Optional.of(plan));
        when(userRepo.findById(5L)).thenReturn(Optional.of(dietitian));
        when(dietitianPatientRepo.findByDietitianUserIdAndPatientUserId(5L, 10L))
            .thenReturn(Optional.of(com.nutrisphere.assignment.DietitianPatient.builder().dietitianUserId(5L).patientUserId(10L).active(true).build()));
        when(planRepo.save(plan)).thenReturn(plan);

        PlanApprovalRequest approvalReq = new PlanApprovalRequest();
        approvalReq.setApproved(true);
        approvalReq.setNotes("Looks great");

        DietPlanResponse res = service.approvePlan(50L, 5L, approvalReq);

        assertEquals(DietPlanStatus.APPROVED, res.getStatus());
        assertEquals(5L, plan.getApprovedBy());
        assertEquals("DIETITIAN", plan.getApprovedByRole());
        assertNotNull(plan.getApprovedAt());
        verify(notifService).send(eq(10L), any(), anyString(), anyString());
        verify(statusHistoryRepo).save(any());
    }

    @Test
    void approvePlan_UnauthorizedDietitian_ThrowsForbidden() {
        DietPlan plan = DietPlan.builder()
            .patientUserId(10L)
            .dietitianUserId(5L)
            .build();
        plan.setId(50L);

        User unauthorizedDietitian = User.builder().role(Role.DIETITIAN).build();
        unauthorizedDietitian.setId(999L);

        when(planRepo.findById(50L)).thenReturn(Optional.of(plan));
        when(userRepo.findById(999L)).thenReturn(Optional.of(unauthorizedDietitian));
        when(dietitianPatientRepo.findByDietitianUserIdAndPatientUserId(999L, 10L))
            .thenReturn(Optional.empty());

        assertThrows(ForbiddenException.class, () -> service.approvePlan(50L, 999L, new PlanApprovalRequest()));
    }

    @Test
    void approvePlan_AssignedDoctor_Success() {
        DietPlan plan = DietPlan.builder()
            .patientUserId(10L)
            .doctorUserId(88L)
            .title("Diet Plan")
            .status(DietPlanStatus.PENDING_REVIEW)
            .build();
        plan.setId(50L);

        User doctor = User.builder().role(Role.DOCTOR).firstName("Rajesh").lastName("Sharma").build();
        doctor.setId(88L);

        when(planRepo.findById(50L)).thenReturn(Optional.of(plan));
        when(userRepo.findById(88L)).thenReturn(Optional.of(doctor));
        when(doctorPatientRepo.findByDoctorUserIdAndPatientUserId(88L, 10L))
            .thenReturn(Optional.of(com.nutrisphere.assignment.DoctorPatient.builder().doctorUserId(88L).patientUserId(10L).active(true).build()));
        when(planRepo.save(plan)).thenReturn(plan);

        PlanApprovalRequest approvalReq = new PlanApprovalRequest();
        approvalReq.setApproved(true);
        approvalReq.setNotes("Clinically cleared for patient.");

        DietPlanResponse res = service.approvePlan(50L, 88L, approvalReq);

        assertEquals(DietPlanStatus.APPROVED, res.getStatus());
        assertEquals(88L, plan.getApprovedBy());
        assertEquals("DOCTOR", plan.getApprovedByRole());
        assertEquals("APPROVED", plan.getDoctorReviewStatus());
        verify(notifService).send(eq(10L), any(), anyString(), anyString());
    }

    @Test
    void approvePlan_UnassignedDoctor_ThrowsForbidden() {
        DietPlan plan = DietPlan.builder()
            .patientUserId(10L)
            .doctorUserId(77L)
            .build();
        plan.setId(50L);

        User doctor = User.builder().role(Role.DOCTOR).build();
        doctor.setId(88L);

        when(planRepo.findById(50L)).thenReturn(Optional.of(plan));
        when(userRepo.findById(88L)).thenReturn(Optional.of(doctor));
        when(doctorPatientRepo.findByDoctorUserIdAndPatientUserId(88L, 10L))
            .thenReturn(Optional.empty());

        ForbiddenException ex = assertThrows(ForbiddenException.class,
            () -> service.approvePlan(50L, 88L, new PlanApprovalRequest()));
        assertTrue(ex.getMessage().contains("Doctor is not actively assigned"));
    }

    @Test
    void requestChanges_AssignedDoctor_Success() {
        DietPlan plan = DietPlan.builder()
            .patientUserId(10L)
            .doctorUserId(88L)
            .status(DietPlanStatus.UNDER_REVIEW)
            .build();
        plan.setId(50L);

        User doctor = User.builder().role(Role.DOCTOR).firstName("Rajesh").lastName("Sharma").build();
        doctor.setId(88L);

        when(planRepo.findById(50L)).thenReturn(Optional.of(plan));
        when(userRepo.findById(88L)).thenReturn(Optional.of(doctor));
        when(doctorPatientRepo.findByDoctorUserIdAndPatientUserId(88L, 10L))
            .thenReturn(Optional.of(com.nutrisphere.assignment.DoctorPatient.builder().doctorUserId(88L).patientUserId(10L).active(true).build()));
        when(planRepo.save(plan)).thenReturn(plan);

        DietPlanResponse res = service.requestChanges(50L, 88L, "Reduce saturated fat in lunch");
        assertEquals(DietPlanStatus.CHANGES_REQUESTED, res.getStatus());
        assertEquals("CHANGES_REQUESTED", plan.getDoctorReviewStatus());
        assertEquals("Reduce saturated fat in lunch", plan.getReviewComments());
    }

    @Test
    void rejectPlan_MandatoryReason_Success() {
        DietPlan plan = DietPlan.builder()
            .patientUserId(10L)
            .dietitianUserId(5L)
            .status(DietPlanStatus.PENDING_REVIEW)
            .build();
        plan.setId(50L);

        User dietitian = User.builder().role(Role.DIETITIAN).firstName("Ananya").lastName("Patel").build();
        dietitian.setId(5L);

        when(planRepo.findById(50L)).thenReturn(Optional.of(plan));
        when(userRepo.findById(5L)).thenReturn(Optional.of(dietitian));
        when(dietitianPatientRepo.findByDietitianUserIdAndPatientUserId(5L, 10L))
            .thenReturn(Optional.of(com.nutrisphere.assignment.DietitianPatient.builder().dietitianUserId(5L).patientUserId(10L).active(true).build()));
        when(planRepo.save(plan)).thenReturn(plan);

        DietPlanResponse res = service.rejectPlan(50L, 5L, "Renal markers conflict with protein target");
        assertEquals(DietPlanStatus.REJECTED, res.getStatus());
        assertEquals("Renal markers conflict with protein target", plan.getReviewComments());
    }

    @Test
    void updatePlan_ApprovedPlanIsImmutable_ThrowsBadRequestException() {
        DietPlan plan = DietPlan.builder()
            .patientUserId(10L)
            .dietitianUserId(5L)
            .status(DietPlanStatus.APPROVED)
            .build();
        plan.setId(50L);

        when(planRepo.findById(50L)).thenReturn(Optional.of(plan));

        DietPlanRequest updateReq = new DietPlanRequest();
        updateReq.setTitle("New Title");

        BadRequestException ex = assertThrows(BadRequestException.class,
            () -> service.updatePlan(50L, 5L, updateReq));
        assertTrue(ex.getMessage().contains("immutable"));
    }

    @Test
    void updatePlan_NotOwner_ThrowsForbiddenException() {
        DietPlan plan = DietPlan.builder()
            .dietitianUserId(5L)
            .status(DietPlanStatus.SUBMITTED)
            .build();
        when(planRepo.findById(50L)).thenReturn(Optional.of(plan));

        assertThrows(ForbiddenException.class, () -> service.updatePlan(50L, 999L, new DietPlanRequest()));
    }

    @Test
    void deleteMeal_ValidatesOwnershipAndPlanMatching() {
        DietPlan plan = DietPlan.builder().dietitianUserId(5L).build();
        plan.setId(10L);

        DietPlan otherPlan = DietPlan.builder().dietitianUserId(5L).build();
        otherPlan.setId(99L);

        DietPlanMeal mealMismatched = DietPlanMeal.builder().dietPlan(otherPlan).build();
        mealMismatched.setId(100L);

        when(planRepo.findById(10L)).thenReturn(Optional.of(plan));
        when(mealRepo.findById(100L)).thenReturn(Optional.of(mealMismatched));

        assertThrows(ForbiddenException.class, () -> service.deleteMeal(10L, 100L, 5L));

        // When meal belongs to plan
        DietPlanMeal correctMeal = DietPlanMeal.builder().dietPlan(plan).build();
        correctMeal.setId(200L);
        when(mealRepo.findById(200L)).thenReturn(Optional.of(correctMeal));

        service.deleteMeal(10L, 200L, 5L);
        verify(itemRepo).deleteByDietPlanMealId(200L);
        verify(mealRepo).delete(correctMeal);
    }

    @Test
    void regenerateDayMeals_Success() {
        DietPlan plan = DietPlan.builder()
            .patientUserId(10L)
            .dietitianUserId(5L)
            .targetCalories(2000.0)
            .targetProteinG(120.0)
            .targetCarbsG(200.0)
            .targetFatG(65.0)
            .build();
        plan.setId(10L);

        DietPlanMeal day1Meal = DietPlanMeal.builder()
            .dietPlan(plan)
            .mealType("BREAKFAST")
            .dayOfWeek("DAY_1")
            .build();
        day1Meal.setId(101L);

        DietPlanMeal day2Meal = DietPlanMeal.builder()
            .dietPlan(plan)
            .mealType("BREAKFAST")
            .dayOfWeek("DAY_2")
            .build();
        day2Meal.setId(102L);

        when(planRepo.findById(10L)).thenReturn(Optional.of(plan));
        when(mealRepo.findByDietPlanIdOrderBySortOrder(10L)).thenReturn(List.of(day1Meal, day2Meal));
        when(mealRepo.save(any(DietPlanMeal.class))).thenAnswer(inv -> {
            DietPlanMeal m = inv.getArgument(0);
            m.setId(300L);
            return m;
        });

        DietPlanResponse resp = service.regenerateDayMeals(10L, 2, 10L);
        assertNotNull(resp);

        // Verify day 2 meal was deleted and day 1 meal was untouched
        verify(itemRepo).deleteByDietPlanMealId(102L);
        verify(mealRepo).delete(day2Meal);
        verify(itemRepo, never()).deleteByDietPlanMealId(101L);
        verify(mealRepo, never()).delete(day1Meal);
    }

    @Test
    void regenerateDayMeals_UnauthorizedUser_ThrowsForbidden() {
        DietPlan plan = DietPlan.builder()
            .patientUserId(10L)
            .dietitianUserId(5L)
            .build();
        plan.setId(10L);

        when(planRepo.findById(10L)).thenReturn(Optional.of(plan));

        assertThrows(ForbiddenException.class, () -> service.regenerateDayMeals(10L, 1, 999L));
    }

    @Test
    void trackMeal_UnapprovedPlan_ThrowsBadRequest() {
        DietPlan submittedPlan = DietPlan.builder()
            .patientUserId(10L)
            .status(DietPlanStatus.SUBMITTED)
            .build();
        submittedPlan.setId(50L);

        DietPlanMeal meal = DietPlanMeal.builder()
            .dietPlan(submittedPlan)
            .mealName("Ragi Dosa")
            .build();
        meal.setId(501L);

        when(mealRepo.findById(501L)).thenReturn(Optional.of(meal));

        MealTrackRequest req = new MealTrackRequest();
        req.setTrackingStatus("COMPLETED");

        assertThrows(BadRequestException.class, () -> service.trackMeal(501L, 10L, req));
    }

    @Test
    void generateOrRegenerateDate_ApprovedPlan_PatientBlocked() {
        DietPlan approvedPlan = DietPlan.builder()
            .patientUserId(10L)
            .dietitianUserId(5L)
            .status(DietPlanStatus.APPROVED)
            .build();
        approvedPlan.setId(10L);

        User patientUser = User.builder().role(Role.PATIENT).build();
        patientUser.setId(10L);

        when(planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(10L, DietPlanStatus.APPROVED))
            .thenReturn(Optional.of(approvedPlan));
        when(userRepo.findById(10L)).thenReturn(Optional.of(patientUser));

        assertThrows(BadRequestException.class, () -> 
            service.generateOrRegenerateDate(10L, 10L, java.time.LocalDate.now()));
    }

    @Test
    void approvePlan_ArchivesPreviousApprovedPlans() {
        DietPlan oldApproved = DietPlan.builder()
            .patientUserId(10L)
            .status(DietPlanStatus.APPROVED)
            .build();
        oldApproved.setId(1L);

        DietPlan newPlan = DietPlan.builder()
            .patientUserId(10L)
            .dietitianUserId(5L)
            .status(DietPlanStatus.SUBMITTED)
            .build();
        newPlan.setId(2L);

        User dietitian = User.builder().role(Role.DIETITIAN).build();
        dietitian.setId(5L);

        when(planRepo.findById(2L)).thenReturn(Optional.of(newPlan));
        when(userRepo.findById(5L)).thenReturn(Optional.of(dietitian));
        when(dietitianPatientRepo.findByDietitianUserIdAndPatientUserId(5L, 10L))
            .thenReturn(Optional.of(com.nutrisphere.assignment.DietitianPatient.builder().dietitianUserId(5L).patientUserId(10L).active(true).build()));
        when(planRepo.save(any(DietPlan.class))).thenAnswer(inv -> inv.getArgument(0));
        when(planRepo.findByPatientUserIdAndStatusOrderByCreatedAtDesc(10L, DietPlanStatus.APPROVED))
            .thenReturn(List.of(oldApproved, newPlan));

        DietPlanResponse resp = service.approvePlan(2L, 5L, null);
        assertNotNull(resp);
        assertEquals(DietPlanStatus.APPROVED, resp.getStatus());

        // Verify the old plan was moved to ARCHIVED
        assertEquals(DietPlanStatus.ARCHIVED, oldApproved.getStatus());
        verify(planRepo).save(oldApproved);
    }

    @Test
    void getDailyReview_NotYetReviewed_ReturnsPending() {
        LocalDate date = LocalDate.of(2026, 11, 11);
        when(dailyReviewRepo.findByPatientUserIdAndPlanDate(10L, date)).thenReturn(Optional.empty());
        when(planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(10L, DietPlanStatus.APPROVED))
            .thenReturn(Optional.empty());
        when(planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(10L, DietPlanStatus.SUBMITTED))
            .thenReturn(Optional.empty());

        var resp = service.getDailyReview(10L, date);
        assertNotNull(resp);
        assertEquals("PENDING", resp.getStatus());
        assertNull(resp.getReviewerName());
        assertNull(resp.getClinicalNotes());
        assertEquals(date, resp.getPlanDate());
    }

    @Test
    void submitDailyReview_ApprovedWithNotes_Success() {
        LocalDate date = LocalDate.of(2026, 11, 11);
        when(dailyReviewRepo.findByPatientUserIdAndPlanDate(10L, date)).thenReturn(Optional.empty());
        when(dailyReviewRepo.save(any(DailyMealReview.class))).thenAnswer(inv -> {
            DailyMealReview r = inv.getArgument(0);
            r.setId(100L);
            return r;
        });

        DailyReviewActionRequest req = DailyReviewActionRequest.builder()
            .status("APPROVED")
            .clinicalNotes("Drink warm cumin water with breakfast. Keep sodium under 2g.")
            .build();

        when(dailyReviewRepo.findByPatientUserIdAndPlanDate(10L, date)).thenReturn(Optional.of(
            DailyMealReview.builder()
                .patientUserId(10L)
                .planDate(date)
                .status("APPROVED")
                .reviewerUserId(3L)
                .reviewerRole("DOCTOR")
                .reviewerName("Dr. Sharma")
                .clinicalNotes("Drink warm cumin water with breakfast. Keep sodium under 2g.")
                .build()
        ));

        var resp = service.submitDailyReview(10L, date, 3L, "DOCTOR", "Dr. Sharma", req);
        assertNotNull(resp);
        assertEquals("APPROVED", resp.getStatus());
        assertEquals("Dr. Sharma", resp.getReviewerName());
        assertEquals("DOCTOR", resp.getReviewerRole());
        assertEquals("Drink warm cumin water with breakfast. Keep sodium under 2g.", resp.getClinicalNotes());

        verify(dailyReviewHistoryRepo).save(any(DailyMealReviewHistory.class));
    }

    @Test
    void getMealsForDate_MapsIngredientDetailsCorrectly() {
        LocalDate date = LocalDate.of(2026, 11, 11);
        DietPlan plan = DietPlan.builder()
            .patientUserId(10L)
            .status(DietPlanStatus.APPROVED)
            .build();
        plan.setId(100L);

        DietPlanMeal meal = DietPlanMeal.builder()
            .dietPlan(plan)
            .mealName("Ragi Idli with Sambhar")
            .mealType("BREAKFAST")
            .planDate(date)
            .sortOrder(2)
            .build();
        meal.setId(200L);

        String sampleIngredients = "[{\"name\":\"Ragi Flour\",\"quantity\":\"60g\"},{\"name\":\"Urad Dal\",\"quantity\":\"25g\"}]";
        MealItem item = MealItem.builder()
            .dietPlanMeal(meal)
            .foodName("Ragi Idli")
            .quantityG(100.0)
            .calories(140.0)
            .proteinG(4.0)
            .carbsG(28.0)
            .fatG(1.0)
            .fiberG(3.0)
            .ingredientsJson(sampleIngredients)
            .build();
        item.setId(300L);

        when(planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(10L, DietPlanStatus.APPROVED))
            .thenReturn(Optional.of(plan));
        when(mealRepo.findByDietPlanIdAndPlanDateOrderBySortOrder(100L, date))
            .thenReturn(List.of(meal));
        when(itemRepo.findByDietPlanMealId(200L))
            .thenReturn(List.of(item));

        var meals = service.getMealsForDate(10L, date);
        assertNotNull(meals);
        assertEquals(1, meals.size());
        var firstMeal = meals.get(0);
        assertEquals(1, firstMeal.getItems().size());
        var firstItem = firstMeal.getItems().get(0);
        assertEquals("Ragi Idli", firstItem.getFoodName());
        assertNotNull(firstItem.getIngredients());
        assertEquals(2, firstItem.getIngredients().size());
        assertEquals("Ragi Flour", firstItem.getIngredients().get(0).getName());
        assertEquals("60g", firstItem.getIngredients().get(0).getQuantity());
        assertEquals("Urad Dal", firstItem.getIngredients().get(1).getName());
        assertEquals("25g", firstItem.getIngredients().get(1).getQuantity());
    }
}
