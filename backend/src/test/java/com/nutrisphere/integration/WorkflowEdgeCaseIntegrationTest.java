package com.nutrisphere.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nutrisphere.assignment.DietitianPatient;
import com.nutrisphere.assignment.DietitianPatientRepository;
import com.nutrisphere.common.enums.ActivityLevel;
import com.nutrisphere.common.enums.Gender;
import com.nutrisphere.common.enums.Status;
import com.nutrisphere.dietitian.DietitianProfile;
import com.nutrisphere.dietitian.DietitianRepository;
import com.nutrisphere.hotel.menu.HotelMeal;
import com.nutrisphere.hotel.menu.HotelMealRepository;
import com.nutrisphere.hotel.profile.HotelProfile;
import com.nutrisphere.hotel.profile.HotelRepository;
import com.nutrisphere.medical.laboratory.LaboratoryReport;
import com.nutrisphere.medical.laboratory.LaboratoryReportRepository;
import com.nutrisphere.medical.laboratory.LaboratoryValue;
import com.nutrisphere.medical.laboratory.LaboratoryValueRepository;
import com.nutrisphere.nutrition.dietplan.DietPlan;
import com.nutrisphere.nutrition.dietplan.DietPlanMeal;
import com.nutrisphere.nutrition.dietplan.DietPlanMealRepository;
import com.nutrisphere.nutrition.dietplan.DietPlanRepository;
import com.nutrisphere.nutrition.dietplan.DietPlanStatus;
import com.nutrisphere.nutrition.dietplan.MealItem;
import com.nutrisphere.nutrition.dietplan.MealItemRepository;
import com.nutrisphere.nutrition.food.FoodItem;
import com.nutrisphere.nutrition.food.FoodRepository;
import com.nutrisphere.nutrition.logging.FoodLog;
import com.nutrisphere.nutrition.logging.FoodLogRepository;
import com.nutrisphere.patient.PatientProfile;
import com.nutrisphere.patient.PatientRepository;
import com.nutrisphere.security.JwtService;
import com.nutrisphere.user.Role;
import com.nutrisphere.user.User;
import com.nutrisphere.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class WorkflowEdgeCaseIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JwtService jwtService;
    @Autowired private UserRepository userRepository;
    @Autowired private PatientRepository patientRepository;
    @Autowired private DietitianRepository dietitianRepository;
    @Autowired private DietitianPatientRepository dietitianPatientRepository;
    @Autowired private HotelRepository hotelRepository;
    @Autowired private HotelMealRepository hotelMealRepository;
    @Autowired private FoodRepository foodRepository;
    @Autowired private FoodLogRepository foodLogRepository;
    @Autowired private LaboratoryReportRepository labReportRepository;
    @Autowired private LaboratoryValueRepository labValueRepository;
    @Autowired private DietPlanRepository dietPlanRepository;
    @Autowired private DietPlanMealRepository dietPlanMealRepository;
    @Autowired private MealItemRepository mealItemRepository;

    private User createActiveUser(String prefix, Role role, String rawPassword) {
        String email = prefix + "-" + UUID.randomUUID() + "@test.local";
        return userRepository.save(User.builder()
            .email(email)
            .passwordHash(passwordEncoder.encode(rawPassword))
            .firstName(prefix)
            .lastName("User")
            .role(role)
            .status(Status.ACTIVE)
            .emailVerified(true)
            .tokenVersion(0)
            .build());
    }

    private String loginAndGetToken(String email, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("email", email, "password", password))))
            .andExpect(status().isOk())
            .andReturn();
        JsonNode root = objectMapper.readTree(res.getResponse().getContentAsString());
        String token = root.path("data").path("accessToken").asText();
        assertFalse(token.isBlank(), "Expected non-blank accessToken from /api/auth/login");
        return token;
    }

    @Test
    void jwtRevocationOnPasswordChangeAndAdminReject() throws Exception {
        User patient = createActiveUser("jwtrev", Role.PATIENT, "OldPass!123");
        String oldToken = loginAndGetToken(patient.getEmail(), "OldPass!123");

        mockMvc.perform(get("/api/users/profile").header("Authorization", "Bearer " + oldToken))
            .andExpect(status().isOk());

        mockMvc.perform(post("/api/users/change-password")
                .header("Authorization", "Bearer " + oldToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "currentPassword", "OldPass!123",
                    "newPassword", "NewPass!456"
                ))))
            .andExpect(status().isOk());

        mockMvc.perform(get("/api/users/profile").header("Authorization", "Bearer " + oldToken))
            .andExpect(status().isUnauthorized());

        String freshToken = loginAndGetToken(patient.getEmail(), "NewPass!456");
        mockMvc.perform(get("/api/users/profile").header("Authorization", "Bearer " + freshToken))
            .andExpect(status().isOk());

        User admin = createActiveUser("admrev", Role.ADMIN, "Admin!1234");
        String adminToken = loginAndGetToken(admin.getEmail(), "Admin!1234");
        User pendingDoc = userRepository.save(User.builder()
            .email("penddoc-" + UUID.randomUUID() + "@test.local")
            .passwordHash(passwordEncoder.encode("DocPass!123"))
            .firstName("Pending")
            .lastName("Doctor")
            .role(Role.DOCTOR)
            .status(Status.PENDING)
            .emailVerified(true)
            .tokenVersion(0)
            .build());
        String staleDocToken = jwtService.generateToken(pendingDoc.getEmail(), Map.of(
            "role", Role.DOCTOR.name(),
            "userId", pendingDoc.getId(),
            "tokenVersion", pendingDoc.getTokenVersion()
        ));

        mockMvc.perform(post("/api/admin/reject/" + pendingDoc.getId())
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"Invalid certificate\"}"))
            .andExpect(status().isOk());

        User updatedDoc = userRepository.findById(pendingDoc.getId()).orElseThrow();
        assertEquals(Status.SUSPENDED, updatedDoc.getStatus());
        assertEquals(1, updatedDoc.getTokenVersion());

        mockMvc.perform(get("/api/users/profile").header("Authorization", "Bearer " + staleDocToken))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void foodCalculationHandlesZeroNegativeAndHouseholdDensities() throws Exception {
        User u = createActiveUser("foodcalc", Role.PATIENT, "Pass!1234");
        String token = loginAndGetToken(u.getEmail(), "Pass!1234");

        FoodItem dal = foodRepository.save(FoodItem.builder()
            .name("Test Moong Dal")
            .caloriesPer100g(105.0)
            .proteinG(7.0)
            .carbsG(19.0)
            .fatG(0.4)
            .fiberG(4.5)
            .ironMg(1.8)
            .active(true)
            .build());

        mockMvc.perform(post("/api/food/calculate")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "foodItemId", dal.getId(),
                    "quantity", 0,
                    "unit", "g"
                ))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.calories").value(0.0));

        mockMvc.perform(post("/api/food/calculate")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "foodItemId", dal.getId(),
                    "quantity", -10,
                    "unit", "g"
                ))))
            .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/food/calculate")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "foodItemId", dal.getId(),
                    "quantity", 1.5,
                    "unit", "cups"
                ))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.calculatedGrams").value(org.hamcrest.Matchers.greaterThan(100.0)));
    }

    @Test
    void labConfirmationExcludesUnconfirmedValuesFromRequirementsAndAnalysis() throws Exception {
        User patient = createActiveUser("labpat", Role.PATIENT, "LabPass!123");
        patientRepository.save(PatientProfile.builder()
            .user(patient)
            .dateOfBirth(LocalDate.of(1996, 5, 10))
            .gender(Gender.FEMALE)
            .heightCm(162.0)
            .weightKg(58.0)
            .activityLevel(ActivityLevel.LIGHTLY_ACTIVE)
            .build());
        String token = loginAndGetToken(patient.getEmail(), "LabPass!123");

        LaboratoryReport report = labReportRepository.save(LaboratoryReport.builder()
            .patientUserId(patient.getId())
            .title("CBC & Micronutrient Panel")
            .reportDate(LocalDate.now().minusDays(2))
            .extractionStatus("DRAFT_EXTRACTION")
            .status("PENDING_CONFIRMATION")
            .build());

        labValueRepository.save(LaboratoryValue.builder()
            .reportId(report.getId())
            .parameterName("Vitamin D (25-OH)")
            .value("8.0")
            .unit("ng/mL")
            .normalRange("30-100 ng/mL")
            .flag("LOW")
            .confirmed(false)
            .build());

        // Blank values should be skipped on confirm; only Ferritin confirmed
        mockMvc.perform(post("/api/medical/laboratory/" + report.getId() + "/confirm-values")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "extractionMethod", "MANUAL_CONFIRMED",
                    "values", List.of(
                        Map.of("parameterName", "Serum Ferritin", "value", "9.5", "unit", "ng/mL", "normalRange", "15-150 ng/mL"),
                        Map.of("parameterName", "Vitamin B12", "value", "   ", "unit", "pg/mL", "normalRange", "200-900 pg/mL")
                    )
                ))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.length()").value(1));

        MvcResult reqRes = mockMvc.perform(get("/api/nutrition/requirements/my")
                .header("Authorization", "Bearer " + token))
            .andExpect(status().isOk())
            .andReturn();
        String reqBody = reqRes.getResponse().getContentAsString();
        assertTrue(reqBody.contains("Ferritin") || reqBody.contains("iron") || reqBody.contains("Iron"));
        assertFalse(reqBody.contains("Vitamin D (25-OH)"), "Unconfirmed lab value must not enter requirement calculations");
    }

    @Test
    void dietPlanLifecyclePreservesApprovedVersionsAndSupportsPutIngredients() throws Exception {
        User patient = createActiveUser("planpat", Role.PATIENT, "PlanPass!123");
        patientRepository.save(PatientProfile.builder()
            .user(patient)
            .dateOfBirth(LocalDate.of(1992, 4, 15))
            .gender(Gender.MALE)
            .heightCm(175.0)
            .weightKg(74.0)
            .activityLevel(ActivityLevel.MODERATELY_ACTIVE)
            .dietaryPreference("VEGETARIAN")
            .allergies("Peanuts")
            .build());
        User dietitian = createActiveUser("plandiet", Role.DIETITIAN, "DietPass!123");
        dietitianRepository.save(DietitianProfile.builder().user(dietitian).specialization("Clinical").build());
        dietitianPatientRepository.save(DietitianPatient.builder()
            .dietitianUserId(dietitian.getId())
            .patientUserId(patient.getId())
            .active(true)
            .build());

        foodRepository.save(FoodItem.builder()
            .name("Plain Khichdi")
            .caloriesPer100g(120.0)
            .proteinG(4.5)
            .carbsG(22.0)
            .fatG(1.5)
            .active(true)
            .build());

        String patToken = loginAndGetToken(patient.getEmail(), "PlanPass!123");
        String dietToken = loginAndGetToken(dietitian.getEmail(), "DietPass!123");

        DietPlan plan = dietPlanRepository.save(DietPlan.builder()
            .patientUserId(patient.getId())
            .dietitianUserId(dietitian.getId())
            .title("Validated 7-Day Plan")
            .startDate(LocalDate.now())
            .endDate(LocalDate.now().plusDays(6))
            .status(DietPlanStatus.PENDING_REVIEW)
            .targetCalories(2000.0)
            .targetProteinG(75.0)
            .targetCarbsG(260.0)
            .targetFatG(55.0)
            .targetFiberG(30.0)
            .targetWaterMl(2800.0)
            .version(1)
            .build());
        DietPlanMeal meal = dietPlanMealRepository.save(DietPlanMeal.builder()
            .dietPlan(plan)
            .planDate(LocalDate.now())
            .mealType("LUNCH")
            .mealName("Dal Khichdi")
            .trackingStatus("PENDING")
            .build());
        mealItemRepository.save(MealItem.builder()
            .dietPlanMeal(meal)
            .foodName("Plain Khichdi")
            .quantityG(200.0)
            .calories(240.0)
            .proteinG(9.0)
            .carbsG(44.0)
            .fatG(3.0)
            .build());

        // Clinician approves
        mockMvc.perform(post("/api/nutrition/diet-plans/" + plan.getId() + "/approve")
                .header("Authorization", "Bearer " + dietToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"approved\":true,\"notes\":\"Approved\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.status").value("APPROVED"));

        // PUT ingredients edit works and recalculates cleanly
        mockMvc.perform(put("/api/nutrition/diet-plans/" + plan.getId() + "/meals/" + meal.getId() + "/ingredients")
                .header("Authorization", "Bearer " + dietToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "mealName", "Custom Khichdi Bowl",
                    "items", List.of(Map.of("foodName", "Plain Khichdi", "quantityG", 250.0, "servingUnit", "g"))
                ))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.mealName").value("Custom Khichdi Bowl"));

        // Track SKIPPED clears actualFood
        mockMvc.perform(post("/api/nutrition/diet-plans/meals/" + meal.getId() + "/track")
                .header("Authorization", "Bearer " + patToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"trackingStatus\":\"SKIPPED\",\"actualFood\":\"Stale Value\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.trackingStatus").value("SKIPPED"))
            .andExpect(jsonPath("$.data.actualFood").isEmpty());

        // Patient cannot directly regenerate an APPROVED plan (clinically locked)
        mockMvc.perform(post("/api/nutrition/diet-plans/" + plan.getId() + "/regenerate-day?day=1")
                .header("Authorization", "Bearer " + patToken))
            .andExpect(status().isBadRequest());

        // Clinician regenerating a day on an APPROVED plan creates a new PENDING_REVIEW version preserving approved v1
        mockMvc.perform(post("/api/nutrition/diet-plans/" + plan.getId() + "/regenerate-day?day=1")
                .header("Authorization", "Bearer " + dietToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.status").value("PENDING_REVIEW"))
            .andExpect(jsonPath("$.data.version").value(2));

        assertEquals(DietPlanStatus.APPROVED, dietPlanRepository.findById(plan.getId()).orElseThrow().getStatus());
    }

    @Test
    void hotelOrderChecksPreferenceDeduplicationAndAuditHistory() throws Exception {
        User nonVegPatient = createActiveUser("nonvegpat", Role.PATIENT, "OrderPass!123");
        patientRepository.save(PatientProfile.builder()
            .user(nonVegPatient)
            .dietaryPreference("NON_VEGETARIAN")
            .build());
        User hotel = createActiveUser("kithotel", Role.HOTEL, "HotelPass!123");
        hotelRepository.save(HotelProfile.builder()
            .user(hotel)
            .hotelName("Verified Partner Kitchen")
            .active(true)
            .verificationStatus("APPROVED")
            .build());

        HotelMeal chickenBowl = hotelMealRepository.save(HotelMeal.builder()
            .hotelUserId(hotel.getId())
            .name("Grilled Tandoori Chicken Bowl")
            .price(280.0)
            .calories(450.0)
            .proteinG(38.0)
            .vegetarian(false)
            .available(true)
            .build());

        String patToken = loginAndGetToken(nonVegPatient.getEmail(), "OrderPass!123");
        String body = objectMapper.writeValueAsString(Map.of(
            "deliveryAddress", "Flat 12B, Bandra West, Mumbai",
            "items", List.of(Map.of("mealId", chickenBowl.getId(), "quantity", 1))
        ));

        MvcResult created = mockMvc.perform(post("/api/orders")
                .header("Authorization", "Bearer " + patToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
            .andExpect(status().isOk())
            .andReturn();
        long orderId = objectMapper.readTree(created.getResponse().getContentAsString()).path("data").path("id").asLong();

        // Identical duplicate within 60 seconds rejected with 409 Conflict
        mockMvc.perform(post("/api/orders")
                .header("Authorization", "Bearer " + patToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
            .andExpect(status().isConflict());

        mockMvc.perform(get("/api/orders/" + orderId + "/history")
                .header("Authorization", "Bearer " + patToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.length()").value(org.hamcrest.Matchers.greaterThanOrEqualTo(1)));
    }

    @Test
    void dpdpAccountErasureDeletesClinicalLogsAndRevokesJwt() throws Exception {
        User tempUser = createActiveUser("dpdpdel", Role.PATIENT, "EraseMe!123");
        patientRepository.save(PatientProfile.builder().user(tempUser).heightCm(170.0).weightKg(68.0).build());
        foodLogRepository.save(FoodLog.builder()
            .patientUserId(tempUser.getId())
            .foodName("Masala Dosa")
            .logDate(LocalDate.now())
            .calories(320.0)
            .build());

        String token = loginAndGetToken(tempUser.getEmail(), "EraseMe!123");

        mockMvc.perform(get("/api/health"))
            .andExpect(status().isOk())
            .andExpect(header().exists("X-Request-Id"));

        mockMvc.perform(delete("/api/privacy/account")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"User privacy test\"}"))
            .andExpect(status().isOk());

        assertTrue(foodLogRepository.findByPatientUserIdAndLogDateOrderByLogTime(tempUser.getId(), LocalDate.now()).isEmpty());
        mockMvc.perform(get("/api/users/profile").header("Authorization", "Bearer " + token))
            .andExpect(status().isUnauthorized());
    }
}
