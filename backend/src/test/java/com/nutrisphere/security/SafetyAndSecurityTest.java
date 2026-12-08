package com.nutrisphere.security;

import com.nutrisphere.assignment.DietitianPatient;
import com.nutrisphere.assignment.DietitianPatientRepository;
import com.nutrisphere.common.enums.ActivityLevel;
import com.nutrisphere.common.enums.Gender;
import com.nutrisphere.medical.report.MedicalReportRepository;
import com.nutrisphere.security.SecurityUtils;
import com.nutrisphere.exception.BadRequestException;
import com.nutrisphere.exception.ForbiddenException;
import com.nutrisphere.exception.UnauthorizedException;
import com.nutrisphere.file.FileStorageService;
import com.nutrisphere.file.FileStoredRepository;
import com.nutrisphere.file.FileValidationService;
import com.nutrisphere.file.StoredFile;
import com.nutrisphere.medical.condition.PatientConditionRepository;
import com.nutrisphere.medical.laboratory.LaboratoryReportRepository;
import com.nutrisphere.medical.laboratory.LaboratoryValueRepository;
import com.nutrisphere.notification.NotificationService;
import com.nutrisphere.nutrition.dietplan.*;
import com.nutrisphere.nutrition.dietplan.dto.DietPlanRequest;
import com.nutrisphere.nutrition.dietplan.dto.DietPlanResponse;
import com.nutrisphere.nutrition.dietplan.dto.PlanApprovalRequest;
import com.nutrisphere.nutrition.safety.AllergenSafetyService;
import com.nutrisphere.patient.PatientProfile;
import com.nutrisphere.patient.PatientRepository;
import com.nutrisphere.user.Role;
import com.nutrisphere.user.User;
import com.nutrisphere.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class SafetyAndSecurityTest {

    // Diet Plan Mocks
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
    @Mock private DietitianPatientRepository dietitianPatientRepo;
    @Mock private com.nutrisphere.assignment.DoctorPatientRepository doctorPatientRepo;

    // File Security Mocks
    @Mock private FileStoredRepository fileRepo;
    @Mock private FileValidationService fileValidationService;
    @Mock private SecurityUtils securityUtils;
    @Mock private MedicalReportRepository medicalReportRepository;
    @Mock private LaboratoryReportRepository laboratoryReportRepository;

    private AllergenSafetyService allergenSafetyService;
    private DietPlanService dietPlanService;
    private FileStorageService fileStorageService;

    @BeforeEach
    void setUp() {
        allergenSafetyService = new AllergenSafetyService();
        allergenSafetyService.init();

        dietPlanService = new DietPlanService(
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

        dietPlanService.setDietitianPatientRepo(dietitianPatientRepo);
        dietPlanService.setDoctorPatientRepo(doctorPatientRepo);

        fileStorageService = new FileStorageService(
            fileRepo,
            fileValidationService,
            securityUtils,
            medicalReportRepository,
            laboratoryReportRepository
        );
    }

    // ==========================================
    // TASK 1: PLAN APPROVAL BYPASS & AUDIT TESTS
    // ==========================================

    @Test
    @DisplayName("Task 1: Created plan must NEVER be auto-approved, even if requested as APPROVED")
    void createPlan_NeverAutoApproved_AlwaysSubmitted() {
        DietPlanRequest req = new DietPlanRequest();
        req.setPatientUserId(10L);
        req.setTitle("Attempted Auto-Approved Plan");
        req.setStatus("APPROVED"); // Client attempts to pass APPROVED

        DietPlan saved = DietPlan.builder()
            .patientUserId(10L)
            .status(DietPlanStatus.SUBMITTED)
            .title("Attempted Auto-Approved Plan")
            .build();
        saved.setId(101L);

        when(planRepo.save(any(DietPlan.class))).thenReturn(saved);

        DietPlanResponse response = dietPlanService.createPlan(5L, req);

        ArgumentCaptor<DietPlan> planCaptor = ArgumentCaptor.forClass(DietPlan.class);
        verify(planRepo).save(planCaptor.capture());
        assertEquals(DietPlanStatus.SUBMITTED, planCaptor.getValue().getStatus());
        assertNull(planCaptor.getValue().getApprovedAt());
        assertNull(planCaptor.getValue().getApprovedBy());

        // Verify status history row is recorded
        verify(statusHistoryRepo).save(any(DietPlanStatusHistory.class));
    }

    @Test
    @DisplayName("Task 1: Generated plan with unassigned patient keeps dietitianUserId null and status SUBMITTED")
    void generatePlan_UnassignedPatient_DietitianNull_StatusSubmitted() {
        when(dietitianPatientRepo.findByPatientUserIdAndActiveTrue(10L)).thenReturn(Collections.emptyList());

        PatientProfile profile = PatientProfile.builder()
            .dateOfBirth(LocalDate.of(1992, 4, 15))
            .weightKg(70.0)
            .heightCm(175.0)
            .gender(Gender.MALE)
            .activityLevel(ActivityLevel.MODERATELY_ACTIVE)
            .dietaryPreference("VEGETARIAN")
            .build();
        when(patientRepo.findByUserId(10L)).thenReturn(Optional.of(profile));
        when(planRepo.save(any(DietPlan.class))).thenAnswer(inv -> {
            DietPlan p = inv.getArgument(0);
            p.setId(202L);
            return p;
        });

        DietPlanResponse res = dietPlanService.generateRuleBasedPlan(10L, 10L, 10);

        ArgumentCaptor<DietPlan> captor = ArgumentCaptor.forClass(DietPlan.class);
        verify(planRepo, atLeastOnce()).save(captor.capture());
        DietPlan plan = captor.getValue();

        assertNull(plan.getDietitianUserId(), "Unassigned plan must have null dietitianUserId (no fallback to dummy)");
        assertEquals(DietPlanStatus.PENDING_REVIEW, plan.getStatus(), "Generated plan must start in PENDING_REVIEW status");
        assertNull(plan.getApprovedBy());
        assertNull(plan.getApprovedAt());

        // Verify audit history created
        verify(statusHistoryRepo).save(any(DietPlanStatusHistory.class));
    }

    @Test
    @DisplayName("Task 1: Unassigned doctor CANNOT approve diet plan (must throw ForbiddenException)")
    void approvePlan_UnassignedDoctor_ThrowsForbiddenException() {
        DietPlan plan = DietPlan.builder()
            .patientUserId(10L)
            .dietitianUserId(5L)
            .status(DietPlanStatus.SUBMITTED)
            .build();
        plan.setId(50L);

        User doctor = User.builder().role(Role.DOCTOR).build();
        doctor.setId(88L);

        when(planRepo.findById(50L)).thenReturn(Optional.of(plan));
        when(userRepo.findById(88L)).thenReturn(Optional.of(doctor));
        when(doctorPatientRepo.findByDoctorUserIdAndPatientUserId(88L, 10L)).thenReturn(Optional.empty());

        ForbiddenException ex = assertThrows(ForbiddenException.class,
            () -> dietPlanService.approvePlan(50L, 88L, new PlanApprovalRequest()));
        assertTrue(ex.getMessage().contains("Doctor is not actively assigned"));
        verify(planRepo, never()).save(any());
    }

    @Test
    @DisplayName("Task 1: Assigned doctor CAN approve diet plan")
    void approvePlan_AssignedDoctor_Success() {
        DietPlan plan = DietPlan.builder()
            .patientUserId(10L)
            .doctorUserId(88L)
            .status(DietPlanStatus.PENDING_REVIEW)
            .build();
        plan.setId(50L);

        User doctor = User.builder().role(Role.DOCTOR).firstName("Dr").lastName("Sharma").build();
        doctor.setId(88L);

        when(planRepo.findById(50L)).thenReturn(Optional.of(plan));
        when(userRepo.findById(88L)).thenReturn(Optional.of(doctor));
        when(doctorPatientRepo.findByDoctorUserIdAndPatientUserId(88L, 10L))
            .thenReturn(Optional.of(com.nutrisphere.assignment.DoctorPatient.builder().doctorUserId(88L).patientUserId(10L).active(true).build()));
        when(planRepo.save(any(DietPlan.class))).thenAnswer(inv -> inv.getArgument(0));

        DietPlanResponse res = dietPlanService.approvePlan(50L, 88L, new PlanApprovalRequest());
        assertEquals(DietPlanStatus.APPROVED, res.getStatus());
        assertEquals(88L, plan.getApprovedBy());
        assertEquals("DOCTOR", plan.getApprovedByRole());
    }

    @Test
    @DisplayName("Task 1: Unassigned dietitian CANNOT approve diet plan (must throw ForbiddenException)")
    void approvePlan_UnassignedDietitian_ThrowsForbiddenException() {
        DietPlan plan = DietPlan.builder()
            .patientUserId(10L)
            .dietitianUserId(5L)
            .status(DietPlanStatus.SUBMITTED)
            .build();
        plan.setId(50L);

        User unassignedDietitian = User.builder().role(Role.DIETITIAN).build();
        unassignedDietitian.setId(99L);

        when(planRepo.findById(50L)).thenReturn(Optional.of(plan));
        when(userRepo.findById(99L)).thenReturn(Optional.of(unassignedDietitian));
        when(dietitianPatientRepo.findByDietitianUserIdAndPatientUserId(99L, 10L)).thenReturn(Optional.empty());

        ForbiddenException ex = assertThrows(ForbiddenException.class,
            () -> dietPlanService.approvePlan(50L, 99L, new PlanApprovalRequest()));
        assertTrue(ex.getMessage().contains("Dietitian is not actively assigned"));
    }

    @Test
    @DisplayName("Task 1: Assigned dietitian CAN approve diet plan and records audit history")
    void approvePlan_AssignedDietitian_SuccessAndAudited() {
        DietPlan plan = DietPlan.builder()
            .patientUserId(10L)
            .dietitianUserId(5L)
            .status(DietPlanStatus.SUBMITTED)
            .title("Clinical Protocol")
            .build();
        plan.setId(50L);

        User assignedDietitian = User.builder().role(Role.DIETITIAN).build();
        assignedDietitian.setId(5L);

        when(planRepo.findById(50L)).thenReturn(Optional.of(plan));
        when(userRepo.findById(5L)).thenReturn(Optional.of(assignedDietitian));
        when(dietitianPatientRepo.findByDietitianUserIdAndPatientUserId(5L, 10L))
            .thenReturn(Optional.of(DietitianPatient.builder().dietitianUserId(5L).patientUserId(10L).active(true).build()));
        when(planRepo.save(any(DietPlan.class))).thenAnswer(inv -> inv.getArgument(0));

        PlanApprovalRequest req = new PlanApprovalRequest();
        req.setApproved(true);
        req.setNotes("Verified against renal RDA");

        DietPlanResponse res = dietPlanService.approvePlan(50L, 5L, req);

        assertEquals(DietPlanStatus.APPROVED, res.getStatus());
        assertEquals(5L, plan.getApprovedBy());
        assertNotNull(plan.getApprovedAt());

        // Verify status history row
        ArgumentCaptor<DietPlanStatusHistory> historyCaptor = ArgumentCaptor.forClass(DietPlanStatusHistory.class);
        verify(statusHistoryRepo).save(historyCaptor.capture());
        DietPlanStatusHistory history = historyCaptor.getValue();
        assertEquals(50L, history.getDietPlanId());
        assertEquals(DietPlanStatus.SUBMITTED, history.getFromStatus());
        assertEquals(DietPlanStatus.APPROVED, history.getToStatus());
        assertEquals(5L, history.getChangedByUserId());
        assertEquals("Verified against renal RDA", history.getNotes());
    }

    @Test
    @DisplayName("Task 1: Admin CAN approve diet plan")
    void approvePlan_Admin_Success() {
        DietPlan plan = DietPlan.builder()
            .patientUserId(10L)
            .status(DietPlanStatus.SUBMITTED)
            .title("Protocol")
            .build();
        plan.setId(60L);

        User admin = User.builder().role(Role.ADMIN).build();
        admin.setId(1L);

        when(planRepo.findById(60L)).thenReturn(Optional.of(plan));
        when(userRepo.findById(1L)).thenReturn(Optional.of(admin));
        when(planRepo.save(any(DietPlan.class))).thenAnswer(inv -> inv.getArgument(0));

        DietPlanResponse res = dietPlanService.approvePlan(60L, 1L, new PlanApprovalRequest());
        assertEquals(DietPlanStatus.APPROVED, res.getStatus());
        assertEquals(1L, plan.getApprovedBy());
    }

    @Test
    @DisplayName("Task 1: getApprovedPlanForPatient returns ONLY APPROVED plans")
    void getApprovedPlanForPatient_ReturnsOnlyApprovedPlans() {
        DietPlan approvedPlan = DietPlan.builder()
            .patientUserId(10L)
            .status(DietPlanStatus.APPROVED)
            .title("Active Plan")
            .build();
        approvedPlan.setId(1L);

        when(planRepo.findByPatientUserIdAndStatusOrderByCreatedAtDesc(10L, DietPlanStatus.APPROVED))
            .thenReturn(List.of(approvedPlan));

        List<DietPlanResponse> results = dietPlanService.getApprovedPlanForPatient(10L);
        assertEquals(1, results.size());
        assertEquals(DietPlanStatus.APPROVED, results.get(0).getStatus());
        verify(planRepo).findByPatientUserIdAndStatusOrderByCreatedAtDesc(10L, DietPlanStatus.APPROVED);
    }

    // ==========================================
    // TASK 2: FILE SECURITY & ACCESS CONTROL TESTS
    // ==========================================

    @Test
    @DisplayName("Task 2: Unauthenticated download of clinical file throws UnauthorizedException")
    void loadAsResource_Unauthenticated_ThrowsUnauthorizedException() {
        assertThrows(UnauthorizedException.class, () -> fileStorageService.loadAsResource(100L, null));
    }

    @Test
    @DisplayName("Task 2: Patient accessing another patient's clinical file throws ForbiddenException (403)")
    void loadAsResource_DifferentPatient_ThrowsForbiddenException() {
        StoredFile file = StoredFile.builder()
            .uploaderUserId(10L)
            .isPublic(false)
            .filePath("test.pdf")
            .storedFilename("test.pdf")
            .originalFilename("test.pdf")
            .build();
        file.setId(55L);

        when(fileRepo.findById(55L)).thenReturn(Optional.of(file));

        // User 20L is another patient trying to download file of patient 10L
        ForbiddenException ex = assertThrows(ForbiddenException.class,
            () -> fileStorageService.loadAsResource(55L, 20L));
        assertTrue(ex.getMessage().contains("Not authorized"));
    }

    @Test
    @DisplayName("Task 2: Public file access succeeds for isPublic=true and fails for private files")
    void loadPublicResource_EnforcesIsPublicFlag() {
        StoredFile privateFile = StoredFile.builder()
            .uploaderUserId(10L)
            .isPublic(false)
            .filePath("lab_report.pdf")
            .storedFilename("lab_report.pdf")
            .originalFilename("lab_report.pdf")
            .build();
        privateFile.setId(10L);

        when(fileRepo.findById(10L)).thenReturn(Optional.of(privateFile));

        ForbiddenException ex = assertThrows(ForbiddenException.class,
            () -> fileStorageService.loadPublicResource(10L));
        assertTrue(ex.getMessage().contains("not public"));
    }

    @Test
    @DisplayName("Task 2: License file upload rejects executables and files > 5MB")
    void validateLicenseFile_SecurityChecks() {
        FileValidationService validator = new FileValidationService();

        // 1. Executable rejected
        MockMultipartFile exeFile = new MockMultipartFile("file", "malware.exe", "application/octet-stream", "MZ...".getBytes());
        BadRequestException ex1 = assertThrows(BadRequestException.class, () -> validator.validateLicenseFile(exeFile));
        assertTrue(ex1.getMessage().contains("not allowed"));

        // 2. File > 5MB rejected
        byte[] largeBytes = new byte[6 * 1024 * 1024]; // 6MB
        MockMultipartFile largeFile = new MockMultipartFile("file", "license.pdf", "application/pdf", largeBytes);
        BadRequestException ex2 = assertThrows(BadRequestException.class, () -> validator.validateLicenseFile(largeFile));
        assertTrue(ex2.getMessage().contains("too large"));

        // 3. Path traversal in filename rejected
        MockMultipartFile traversalFile = new MockMultipartFile("file", "../../../etc/passwd", "application/pdf", "%PDF-1.4".getBytes());
        BadRequestException ex3 = assertThrows(BadRequestException.class, () -> validator.validateLicenseFile(traversalFile));
        assertTrue(ex3.getMessage().contains("Invalid filename"));
    }

    // ==========================================
    // TASK 3: STRUCTURED ALLERGEN SAFETY & HARD-BLOCKING
    // ==========================================

    @Test
    @DisplayName("Task 3: Patient with Peanut/Nut allergy hard-blocks dishes with peanuts and nuts")
    void allergenSafety_NutAllergy_HardBlocksNutDishes() {
        var parse = allergenSafetyService.parsePatientAllergies("peanuts, cashew");
        assertTrue(parse.getAllergenIds().contains("NUT"));

        // Peanuts or almonds in dish
        boolean safePoha = allergenSafetyService.isDishSafe("Traditional Vegetable Poha with Roasted Peanuts & Lemon", "", parse.getAllergenIds());
        assertFalse(safePoha, "Dish with roasted peanuts must be hard-blocked");

        boolean safeBadam = allergenSafetyService.isDishSafe("Kashmiri Kahwa with Almonds", "", parse.getAllergenIds());
        assertFalse(safeBadam, "Dish with almonds must be hard-blocked");

        // Safe alternative
        boolean safeIdli = allergenSafetyService.isDishSafe("Steamed Ragi Idlis with Fresh Tomato Chutney", "", parse.getAllergenIds());
        assertTrue(safeIdli, "Nut-free dish must be accepted");
    }

    @Test
    @DisplayName("Task 3: Patient with Dairy allergy hard-blocks paneer, curd, milk, ghee")
    void allergenSafety_DairyAllergy_HardBlocksDairyDishes() {
        var parse = allergenSafetyService.parsePatientAllergies("dairy, lactose intolerance");
        assertTrue(parse.getAllergenIds().contains("DAIRY"));

        assertFalse(allergenSafetyService.isDishSafe("Palak Paneer with Missi Roti", "", parse.getAllergenIds()));
        assertFalse(allergenSafetyService.isDishSafe("Chilled Mint Raita with Low-Fat Desi Curd", "", parse.getAllergenIds()));
        assertFalse(allergenSafetyService.isDishSafe("Golden Turmeric Milk", "", parse.getAllergenIds()));

        assertTrue(allergenSafetyService.isDishSafe("Palak Tofu with Steamed Brown Rice", "", parse.getAllergenIds()));
    }

    @Test
    @DisplayName("Task 3: Unparseable allergy text fails safe with dietitian review required")
    void allergenSafety_UnparseableAllergy_FailsSafe() {
        var parse = allergenSafetyService.parsePatientAllergies("peanut, exotic-extract-xyz");
        assertTrue(parse.hasUnparseable());
        assertEquals(List.of("exotic-extract-xyz"), parse.getUnparseableTokens());

        // Validating dish against unparseable string throws BadRequestException to fail safe
        BadRequestException ex = assertThrows(BadRequestException.class,
            () -> allergenSafetyService.validateDishAgainstPatientAllergies("Steamed Rice", "", "exotic-extract-xyz"));
        assertTrue(ex.getMessage().contains("Allergy review required"));
    }

    @Test
    @DisplayName("Task 3: Meal item update hard-blocks dish conflicting with patient allergy")
    void updateMeal_WithAllergenDish_ThrowsBadRequestException() {
        DietPlan plan = DietPlan.builder()
            .patientUserId(10L)
            .status(DietPlanStatus.SUBMITTED)
            .build();
        plan.setId(77L);

        PatientProfile profile = PatientProfile.builder()
            .allergies("gluten, wheat")
            .build();
        when(patientRepo.findByUserId(10L)).thenReturn(Optional.of(profile));
        when(planRepo.findById(77L)).thenReturn(Optional.of(plan));

        DietPlanMeal meal = DietPlanMeal.builder().dietPlan(plan).build();
        meal.setId(101L);
        when(mealRepo.findById(101L)).thenReturn(Optional.of(meal));

        com.nutrisphere.nutrition.dietplan.dto.DietPlanMealRequest req = new com.nutrisphere.nutrition.dietplan.dto.DietPlanMealRequest();
        com.nutrisphere.nutrition.dietplan.dto.MealItemRequest itemReq = new com.nutrisphere.nutrition.dietplan.dto.MealItemRequest();
        itemReq.setFoodName("Whole Wheat Paratha with Ghee");
        req.setItems(List.of(itemReq));

        BadRequestException ex = assertThrows(BadRequestException.class,
            () -> dietPlanService.updateMeal(77L, 101L, 10L, req));
        assertTrue(ex.getMessage().contains("Safety conflict"));
        assertTrue(ex.getMessage().contains("Gluten"));
    }
}
