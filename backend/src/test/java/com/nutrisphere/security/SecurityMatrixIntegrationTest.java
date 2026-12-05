package com.nutrisphere.security;

import com.nutrisphere.common.enums.Status;
import com.nutrisphere.user.Role;
import com.nutrisphere.user.User;
import com.nutrisphere.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityMatrixIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    private String patientToken;
    private String doctorToken;
    private String dietitianToken;
    private String hotelToken;
    private String adminToken;

    @BeforeEach
    void setUpUsersAndTokens() {
        patientToken = ensureUserAndToken("sec-patient@test.local", Role.PATIENT);
        doctorToken = ensureUserAndToken("sec-doctor@test.local", Role.DOCTOR);
        dietitianToken = ensureUserAndToken("sec-dietitian@test.local", Role.DIETITIAN);
        hotelToken = ensureUserAndToken("sec-hotel@test.local", Role.HOTEL);
        adminToken = ensureUserAndToken("sec-admin@test.local", Role.ADMIN);
    }

    private String ensureUserAndToken(String email, Role role) {
        User u = userRepository.findByEmail(email).orElseGet(() ->
            userRepository.save(User.builder()
                .email(email)
                .passwordHash(passwordEncoder.encode("TestOnly!99"))
                .firstName(role.name())
                .lastName("Tester")
                .role(role)
                .status(Status.ACTIVE)
                .emailVerified(true)
                .build())
        );
        return jwtService.generateToken(u.getEmail(), Map.of(
            "role", role.name(),
            "userId", u.getId(),
            "firstName", u.getFirstName()
        ));
    }

    @Test
    void publicHealthEndpointsAreOpenAndMetricsRequireAdmin() throws Exception {
        mockMvc.perform(get("/api/health")).andExpect(status().isOk());
        mockMvc.perform(get("/actuator/health")).andExpect(status().isOk());

        mockMvc.perform(get("/actuator/metrics")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/actuator/metrics").header("Authorization", "Bearer " + patientToken))
            .andExpect(status().isForbidden());
        mockMvc.perform(get("/actuator/metrics").header("Authorization", "Bearer " + adminToken))
            .andExpect(status().isOk());
    }

    @Test
    void adminEndpointsEnforce401And403Matrix() throws Exception {
        for (String endpoint : new String[]{"/api/admin/stats", "/api/admin/audit-logs", "/api/admin/system-health", "/api/admin/config"}) {
            mockMvc.perform(get(endpoint)).andExpect(status().isUnauthorized());
            mockMvc.perform(get(endpoint).header("Authorization", "Bearer " + patientToken)).andExpect(status().isForbidden());
            mockMvc.perform(get(endpoint).header("Authorization", "Bearer " + doctorToken)).andExpect(status().isForbidden());
            mockMvc.perform(get(endpoint).header("Authorization", "Bearer " + dietitianToken)).andExpect(status().isForbidden());
            mockMvc.perform(get(endpoint).header("Authorization", "Bearer " + hotelToken)).andExpect(status().isForbidden());
            mockMvc.perform(get(endpoint).header("Authorization", "Bearer " + adminToken)).andExpect(status().isOk());
        }
    }

    @Test
    void doctorAndDietitianEndpointsEnforce401And403Matrix() throws Exception {
        mockMvc.perform(get("/api/doctors/patients")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/doctors/patients").header("Authorization", "Bearer " + patientToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/doctors/patients").header("Authorization", "Bearer " + dietitianToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/doctors/patients").header("Authorization", "Bearer " + hotelToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/doctors/patients").header("Authorization", "Bearer " + doctorToken)).andExpect(status().isOk());

        mockMvc.perform(get("/api/dietitians/patients")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/dietitians/patients").header("Authorization", "Bearer " + patientToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/dietitians/patients").header("Authorization", "Bearer " + doctorToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/dietitians/patients").header("Authorization", "Bearer " + hotelToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/dietitians/patients").header("Authorization", "Bearer " + dietitianToken)).andExpect(status().isOk());
    }

    @Test
    void hotelPatientLabNutritionPrivacyAnd2faMatrix() throws Exception {
        // Hotel kitchen profile endpoint
        mockMvc.perform(get("/api/hotel/profile")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/hotel/profile").header("Authorization", "Bearer " + patientToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/hotel/profile").header("Authorization", "Bearer " + doctorToken)).andExpect(status().isForbidden());

        // Food logs (Patient)
        mockMvc.perform(get("/api/food-logs/today")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/food-logs/today").header("Authorization", "Bearer " + doctorToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/food-logs/today").header("Authorization", "Bearer " + hotelToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/food-logs/today").header("Authorization", "Bearer " + patientToken)).andExpect(status().isOk());

        // Laboratory reports
        mockMvc.perform(get("/api/medical/laboratory/my")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/medical/laboratory/my").header("Authorization", "Bearer " + hotelToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/medical/laboratory/my").header("Authorization", "Bearer " + doctorToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/medical/laboratory/my").header("Authorization", "Bearer " + patientToken)).andExpect(status().isOk());

        // Nutrition diet plans
        mockMvc.perform(get("/api/nutrition/diet-plans/my")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/nutrition/diet-plans/my").header("Authorization", "Bearer " + hotelToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/nutrition/diet-plans/my").header("Authorization", "Bearer " + patientToken)).andExpect(status().isOk());

        // Privacy consents (authenticated)
        mockMvc.perform(get("/api/privacy/consents")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/privacy/consents").header("Authorization", "Bearer " + patientToken)).andExpect(status().isOk());

        // 2FA setup (Doctor / Dietitian / Admin only)
        mockMvc.perform(post("/api/auth/2fa/setup")).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/auth/2fa/setup").header("Authorization", "Bearer " + patientToken)).andExpect(status().isForbidden());
        mockMvc.perform(post("/api/auth/2fa/setup").header("Authorization", "Bearer " + hotelToken)).andExpect(status().isForbidden());
        mockMvc.perform(post("/api/auth/2fa/setup").header("Authorization", "Bearer " + doctorToken)).andExpect(status().isOk());
        mockMvc.perform(post("/api/auth/2fa/setup").header("Authorization", "Bearer " + dietitianToken)).andExpect(status().isOk());
        mockMvc.perform(post("/api/auth/2fa/setup").header("Authorization", "Bearer " + adminToken)).andExpect(status().isOk());
    }

    @Test
    void consultationsReportsProgressCategoriesAndAdminMutationsEnforceMatrix() throws Exception {
        // Consultations: patient & dietitian/doctor vs hotel & unauthenticated
        mockMvc.perform(get("/api/medical/consultations")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/medical/consultations").header("Authorization", "Bearer " + patientToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/medical/consultations").header("Authorization", "Bearer " + hotelToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/medical/consultations").header("Authorization", "Bearer " + doctorToken)).andExpect(status().isOk());
        mockMvc.perform(get("/api/medical/consultations").header("Authorization", "Bearer " + dietitianToken)).andExpect(status().isOk());
        mockMvc.perform(get("/api/medical/consultations/my").header("Authorization", "Bearer " + patientToken)).andExpect(status().isOk());

        // Dietitian cohort adherence endpoint
        mockMvc.perform(get("/api/dietitians/adherence")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/dietitians/adherence").header("Authorization", "Bearer " + patientToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/dietitians/adherence").header("Authorization", "Bearer " + hotelToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/dietitians/adherence").header("Authorization", "Bearer " + dietitianToken)).andExpect(status().isOk());

        // Hotel category mutations locked to HOTEL
        mockMvc.perform(post("/api/hotel/categories")
                .contentType("application/json").content("{\"name\":\"Test\"}"))
            .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/hotel/categories")
                .header("Authorization", "Bearer " + patientToken)
                .contentType("application/json").content("{\"name\":\"Test\"}"))
            .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/hotel/categories/999")
                .header("Authorization", "Bearer " + doctorToken))
            .andExpect(status().isForbidden());

        // Admin user governance mutations locked to ADMIN
        mockMvc.perform(put("/api/admin/users/1/status")
                .contentType("application/json").content("{\"status\":\"SUSPENDED\"}"))
            .andExpect(status().isUnauthorized());
        mockMvc.perform(put("/api/admin/users/1/status")
                .header("Authorization", "Bearer " + doctorToken)
                .contentType("application/json").content("{\"status\":\"SUSPENDED\"}"))
            .andExpect(status().isForbidden());
        mockMvc.perform(put("/api/admin/users/1/role")
                .header("Authorization", "Bearer " + dietitianToken)
                .contentType("application/json").content("{\"role\":\"ADMIN\"}"))
            .andExpect(status().isForbidden());

        // Progress measurement update locked cleanly
        mockMvc.perform(put("/api/nutrition/progress/measurements/999")
                .contentType("application/json").content("{\"weightKg\":70}"))
            .andExpect(status().isUnauthorized());
        mockMvc.perform(put("/api/nutrition/progress/measurements/999")
                .header("Authorization", "Bearer " + hotelToken)
                .contentType("application/json").content("{\"weightKg\":70}"))
            .andExpect(status().isForbidden());
    }
}
