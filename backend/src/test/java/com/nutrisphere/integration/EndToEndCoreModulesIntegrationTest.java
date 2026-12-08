package com.nutrisphere.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nutrisphere.assignment.DietitianPatient;
import com.nutrisphere.assignment.DietitianPatientRepository;
import com.nutrisphere.assignment.DoctorPatient;
import com.nutrisphere.assignment.DoctorPatientRepository;
import com.nutrisphere.common.enums.Status;
import com.nutrisphere.dietitian.DietitianProfile;
import com.nutrisphere.dietitian.DietitianRepository;
import com.nutrisphere.doctor.DoctorProfile;
import com.nutrisphere.doctor.DoctorRepository;
import com.nutrisphere.medical.laboratory.LaboratoryReport;
import com.nutrisphere.medical.laboratory.LaboratoryReportRepository;
import com.nutrisphere.medical.laboratory.LaboratoryValue;
import com.nutrisphere.medical.laboratory.LaboratoryValueRepository;
import com.nutrisphere.nutrition.dietplan.DietPlanRepository;
import com.nutrisphere.patient.PatientProfile;
import com.nutrisphere.patient.PatientRepository;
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
class EndToEndCoreModulesIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private UserRepository userRepository;
    @Autowired private PatientRepository patientRepository;
    @Autowired private DoctorRepository doctorRepository;
    @Autowired private DietitianRepository dietitianRepository;
    @Autowired private DoctorPatientRepository doctorPatientRepository;
    @Autowired private DietitianPatientRepository dietitianPatientRepository;
    @Autowired private LaboratoryReportRepository labReportRepository;
    @Autowired private LaboratoryValueRepository labValueRepository;
    @Autowired private DietPlanRepository dietPlanRepository;

    private User createActiveUser(String prefix, Role role, String rawPassword) {
        String email = (prefix + "-" + UUID.randomUUID() + "@core-e2e.local").toLowerCase();
        return userRepository.save(User.builder()
            .email(email)
            .passwordHash(passwordEncoder.encode(rawPassword))
            .firstName(prefix)
            .lastName("Tester")
            .role(role)
            .status(Status.ACTIVE)
            .emailVerified(true)
            .tokenVersion(0)
            .build());
    }

    private String loginToken(String email, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("email", email, "password", password))))
            .andExpect(status().isOk())
            .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("accessToken").asText();
    }

    @Test
    void fullClinicalWorkflow_ProfileGate_LabsProvenance_UnifiedAssessment_30DayPlan_DoctorInbox_AndRbac() throws Exception {
        User patient = createActiveUser("PatCore", Role.PATIENT, "CorePass!123");
        User doctor = createActiveUser("DocCore", Role.DOCTOR, "DocPass!123");
        User otherDoctor = createActiveUser("DocUnassigned", Role.DOCTOR, "DocPass!123");
        User dietitian = createActiveUser("DietCore", Role.DIETITIAN, "DietPass!123");

        patientRepository.save(PatientProfile.builder().user(patient).build());
        doctorRepository.save(DoctorProfile.builder().user(doctor).specialization("Internal Medicine").licenseNumber("MD-991").verificationStatus("APPROVED").build());
        doctorRepository.save(DoctorProfile.builder().user(otherDoctor).specialization("Cardiology").licenseNumber("MD-992").verificationStatus("APPROVED").build());
        dietitianRepository.save(DietitianProfile.builder().user(dietitian).specialization("Clinical Nutrition").licenseNumber("RD-881").verificationStatus("APPROVED").build());

        doctorPatientRepository.save(DoctorPatient.builder().doctorUserId(doctor.getId()).patientUserId(patient.getId()).active(true).build());
        dietitianPatientRepository.save(DietitianPatient.builder().dietitianUserId(dietitian.getId()).patientUserId(patient.getId()).active(true).build());

        String patToken = loginToken(patient.getEmail(), "CorePass!123");
        String docToken = loginToken(doctor.getEmail(), "DocPass!123");
        String otherDocToken = loginToken(otherDoctor.getEmail(), "DocPass!123");
        String dietToken = loginToken(dietitian.getEmail(), "DietPass!123");

        // MODULE 1: Incomplete profile must block diet plan generation with clear missing fields
        mockMvc.perform(post("/api/nutrition/diet-plans/generate-ai?durationDays=30")
                .header("Authorization", "Bearer " + patToken))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("Date of Birth")));

        // Complete patient profile with Personal, Medical & Lifestyle details
        Map<String, Object> profilePayload = Map.ofEntries(
            Map.entry("firstName", "Ananya"),
            Map.entry("lastName", "Clinical"),
            Map.entry("phoneNumber", "+919876500112"),
            Map.entry("dateOfBirth", "1992-06-15"),
            Map.entry("gender", "FEMALE"),
            Map.entry("heightCm", 162.0),
            Map.entry("weightKg", 64.0),
            Map.entry("activityLevel", "MODERATELY_ACTIVE"),
            Map.entry("address", "Pune, Maharashtra"),
            Map.entry("diagnosedConditions", "Type 2 Diabetes, Mild Anemia"),
            Map.entry("diabetesType", "TYPE_2"),
            Map.entry("allergies", "Peanuts"),
            Map.entry("dietaryRestrictions", "Low added sugar"),
            Map.entry("dietaryPreference", "VEGETARIAN"),
            Map.entry("regionalFoodPreferences", "Maharashtrian, South Indian"),
            Map.entry("foodsLiked", "Moong dal, Jowar bhakri, Poha"),
            Map.entry("foodsDisliked", "Bitter gourd"),
            Map.entry("sleepRoutine", "11:00 PM - 6:30 AM"),
            Map.entry("workSchedule", "9 AM - 6 PM Desk Work"),
            Map.entry("cookingPreferences", "Home cooked minimal oil"),
            Map.entry("healthGoals", "WEIGHT_LOSS")
        );

        mockMvc.perform(put("/api/patients/profile")
                .header("Authorization", "Bearer " + patToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(profilePayload)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.profileComplete").value(true))
            .andExpect(jsonPath("$.data.diabetesType").value("TYPE_2"))
            .andExpect(jsonPath("$.data.regionalFoodPreferences").value("Maharashtrian, South Indian"));

        // MODULE 2: Confirmed & unconfirmed lab reports + user correction provenance
        LaboratoryReport confirmedReport = labReportRepository.save(LaboratoryReport.builder()
            .patientUserId(patient.getId())
            .title("HbA1c & Iron Panel")
            .reportDate(LocalDate.now().minusDays(2))
            .extractionStatus("EXTRACTED")
            .build());
        LaboratoryValue valHbA1c = labValueRepository.save(LaboratoryValue.builder()
            .reportId(confirmedReport.getId())
            .parameterName("HbA1c")
            .value("7.9")
            .unit("%")
            .normalRange("4.0 - 5.6")
            .confirmed(false)
            .build());

        mockMvc.perform(post("/api/medical/laboratory/" + confirmedReport.getId() + "/confirm-values")
                .header("Authorization", "Bearer " + patToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("values", List.of(Map.of(
                    "parameterName", "HbA1c",
                    "value", "7.4",
                    "unit", "%",
                    "normalRange", "4.0 - 5.6",
                    "originalExtractedValue", "7.9"
                ))))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data[0].originalExtractedValue").value("7.9"))
            .andExpect(jsonPath("$.data[0].value").value("7.4"))
            .andExpect(jsonPath("$.data[0].confirmed").value(true));

        List<LaboratoryValue> savedVals = labValueRepository.findByReportId(confirmedReport.getId());
        Long persistedValId = savedVals.get(0).getId();

        // Update confirmed value via PUT /values/{valueId} and verify original value preserved
        mockMvc.perform(put("/api/medical/laboratory/values/" + persistedValId)
                .header("Authorization", "Bearer " + docToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "parameterName", "HbA1c",
                    "value", "7.3",
                    "unit", "%"
                ))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.originalExtractedValue").value("7.9"))
            .andExpect(jsonPath("$.data.correctedByUserId").value(doctor.getId()))
            .andExpect(jsonPath("$.data.correctedAt").isNotEmpty());

        // MODULE 3 & 4: Unified Health Assessment + Transparent Requirements
        MvcResult assessRes = mockMvc.perform(get("/api/nutrition/assessment/my")
                .header("Authorization", "Bearer " + patToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.profileComplete").value(true))
            .andExpect(jsonPath("$.data.readyForDietPlanGeneration").value(true))
            .andExpect(jsonPath("$.data.nutritionalRequirements.formulaUsed").value(org.hamcrest.Matchers.containsString("Mifflin-St Jeor")))
            .andExpect(jsonPath("$.data.nutritionalRequirements.inputSummary").isNotEmpty())
            .andReturn();
        JsonNode assessJson = objectMapper.readTree(assessRes.getResponse().getContentAsString()).path("data");
        assertTrue(assessJson.path("relevantLaboratoryFindings").size() >= 1);

        // MODULE 5 & 7: Strict AI endpoint without key must fail honestly (503) and NEVER silently create a rule-based plan
        long plansBeforeAiAttempt = dietPlanRepository.count();
        mockMvc.perform(post("/api/nutrition/diet-plans/generate-ai?durationDays=30")
                .header("Authorization", "Bearer " + patToken))
            .andExpect(status().isServiceUnavailable())
            .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("AI")));
        assertEquals(plansBeforeAiAttempt, dietPlanRepository.count(), "Strict AI failure must not silently insert a hardcoded plan");

        // Explicit Rule-Based 30-day catalog generation succeeds, creates all 30 dates, and is visible in Calendar & Date view
        LocalDate start = LocalDate.now();
        MvcResult rbRes = mockMvc.perform(post("/api/nutrition/diet-plans/generate-rule-based?durationDays=30&startDate=" + start)
                .header("Authorization", "Bearer " + patToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.daysGenerated").value(30))
            .andExpect(jsonPath("$.data.totalDays").value(30))
            .andExpect(jsonPath("$.data.batchStatus").value("COMPLETED"))
            .andExpect(jsonPath("$.data.status").value("PENDING_REVIEW"))
            .andReturn();
        Long planId = objectMapper.readTree(rbRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        mockMvc.perform(get("/api/nutrition/diet-plans/calendar?year=" + start.getYear() + "&month=" + start.getMonthValue())
                .header("Authorization", "Bearer " + patToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.days[?(@.date=='" + start + "')].hasPlan").value(org.hamcrest.Matchers.hasItem(true)));

        mockMvc.perform(get("/api/nutrition/diet-plans/date/" + start)
                .header("Authorization", "Bearer " + patToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.length()").value(org.hamcrest.Matchers.greaterThanOrEqualTo(3)));

        // Clinician approves 30-day plan
        mockMvc.perform(post("/api/nutrition/diet-plans/" + planId + "/approve")
                .header("Authorization", "Bearer " + dietToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"approved\":true,\"notes\":\"Approved with glycemic & allergen checks\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.status").value("APPROVED"));

        // MODULE 9: Bidirectional Patient <-> Doctor Messaging + Doctor Inbox
        mockMvc.perform(post("/api/care-team/messages")
                .header("Authorization", "Bearer " + patToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "recipientUserId", doctor.getId(),
                    "content", "Doctor, my fasting sugar was 132 mg/dL today."
                ))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.recipientUserId").value(doctor.getId()));

        mockMvc.perform(get("/api/care-team/inbox")
                .header("Authorization", "Bearer " + docToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data[0].patientUserId").value(patient.getId()))
            .andExpect(jsonPath("$.data[0].unreadCount").value(1))
            .andExpect(jsonPath("$.data[0].lastMessage").value(org.hamcrest.Matchers.containsString("132 mg/dL")));

        // Mark read & Doctor sends reply -> Patient receives reply & Doctor inbox unread drops to 0
        mockMvc.perform(post("/api/care-team/messages/read?senderUserId=" + patient.getId())
                .header("Authorization", "Bearer " + docToken))
            .andExpect(status().isOk());

        mockMvc.perform(post("/api/care-team/messages")
                .header("Authorization", "Bearer " + docToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "recipientUserId", patient.getId(),
                    "content", "Please hydrate well and continue evening walk; review in 3 days."
                ))))
            .andExpect(status().isOk());

        mockMvc.perform(get("/api/care-team/inbox")
                .header("Authorization", "Bearer " + docToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data[0].unreadCount").value(0))
            .andExpect(jsonPath("$.data[0].lastMessage").value(org.hamcrest.Matchers.containsString("hydrate well")));

        mockMvc.perform(get("/api/care-team/messages?targetUserId=" + doctor.getId())
                .header("Authorization", "Bearer " + patToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.length()").value(2));

        // RBAC Security Check: Unassigned doctor must receive 403 Forbidden
        mockMvc.perform(get("/api/care-team/messages?targetUserId=" + patient.getId())
                .header("Authorization", "Bearer " + otherDocToken))
            .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/nutrition/assessment/patient/" + patient.getId())
                .header("Authorization", "Bearer " + otherDocToken))
            .andExpect(status().isForbidden());

        // DPDP Erasure must succeed cleanly even when 30-day DietPlans, MealItems, UnifiedAssessments & ChatMessages exist
        mockMvc.perform(delete("/api/privacy/account")
                .header("Authorization", "Bearer " + patToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"DPDP regression verify\"}"))
            .andExpect(status().isOk());

        assertNotNull(valHbA1c.getId());
    }
}
