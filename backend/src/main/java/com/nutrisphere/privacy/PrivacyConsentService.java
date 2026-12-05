package com.nutrisphere.privacy;

import com.nutrisphere.audit.AuditService;
import com.nutrisphere.exception.ForbiddenException;
import com.nutrisphere.exception.ResourceNotFoundException;
import com.nutrisphere.medical.laboratory.LaboratoryReport;
import com.nutrisphere.medical.laboratory.LaboratoryReportRepository;
import com.nutrisphere.medical.laboratory.LaboratoryValueRepository;
import com.nutrisphere.nutrition.dietplan.DietPlanRepository;
import com.nutrisphere.nutrition.food.UserFavoriteFoodRepository;
import com.nutrisphere.nutrition.hydration.WaterLogRepository;
import com.nutrisphere.nutrition.logging.FoodLogRepository;
import com.nutrisphere.nutrition.progress.MeasurementRepository;
import com.nutrisphere.nutrition.progress.ProgressRepository;
import com.nutrisphere.patient.PatientProfile;
import com.nutrisphere.patient.PatientRepository;
import com.nutrisphere.user.Role;
import com.nutrisphere.user.User;
import com.nutrisphere.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
public class PrivacyConsentService {

    private final UserConsentRepository consentRepo;
    private final UserRepository userRepo;
    private final PatientRepository patientRepo;
    private final LaboratoryReportRepository labReportRepo;
    private final LaboratoryValueRepository labValueRepo;
    private final FoodLogRepository foodLogRepo;
    private final WaterLogRepository waterLogRepo;
    private final ProgressRepository progressRepo;
    private final MeasurementRepository measurementRepo;
    private final DietPlanRepository dietPlanRepo;
    private final UserFavoriteFoodRepository favoriteFoodRepo;
    private final AuditService auditService;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.careteam.ChatMessageRepository chatMessageRepo;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.careteam.AppointmentRepository appointmentRepo;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.careteam.ClinicalInstructionRepository clinicalInstructionRepo;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.medical.report.MedicalReportRepository medicalReportRepo;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.medical.history.MedicalHistoryRepository medicalHistoryRepo;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.medical.consultation.ConsultationRepository consultationRepo;

    public UserConsent getOrCreateConsent(Long userId) {
        return consentRepo.findByUserId(userId).orElseGet(() ->
            consentRepo.save(UserConsent.builder().userId(userId).build())
        );
    }

    @Transactional
    public UserConsent updateConsent(Long userId, Map<String, Boolean> updates) {
        UserConsent consent = getOrCreateConsent(userId);
        if (updates.containsKey("shareLabsWithDoctor")) {
            consent.setShareLabsWithDoctor(Boolean.TRUE.equals(updates.get("shareLabsWithDoctor")));
        }
        if (updates.containsKey("shareLabsWithDietitian")) {
            consent.setShareLabsWithDietitian(Boolean.TRUE.equals(updates.get("shareLabsWithDietitian")));
        }
        if (updates.containsKey("shareLogsWithHotel")) {
            consent.setShareLogsWithHotel(Boolean.TRUE.equals(updates.get("shareLogsWithHotel")));
        }
        if (updates.containsKey("allowAiProcessing")) {
            consent.setAllowAiProcessing(Boolean.TRUE.equals(updates.get("allowAiProcessing")));
        }
        if (updates.containsKey("allowEmailReminders")) {
            consent.setAllowEmailReminders(Boolean.TRUE.equals(updates.get("allowEmailReminders")));
        }
        UserConsent saved = consentRepo.save(consent);
        auditService.log(userId, "CONSENT_UPDATED", "USER_CONSENT", saved.getId(),
            "Updated privacy consent flags");
        return saved;
    }

    public void assertLabShareConsent(Long patientUserId, Role viewerRole) {
        if (viewerRole == Role.PATIENT || viewerRole == Role.ADMIN) {
            return;
        }
        UserConsent consent = consentRepo.findByUserId(patientUserId).orElse(null);
        if (consent == null) {
            return; // Default sharing unless restricted
        }
        if (viewerRole == Role.DOCTOR && !consent.isShareLabsWithDoctor()) {
            throw new ForbiddenException("Patient has restricted laboratory report visibility for doctors.");
        }
        if (viewerRole == Role.DIETITIAN && !consent.isShareLabsWithDietitian()) {
            throw new ForbiddenException("Patient has restricted laboratory report visibility for dietitians.");
        }
    }

    public Map<String, Object> exportPersonalData(Long userId) {
        User user = userRepo.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User", userId));

        Map<String, Object> export = new LinkedHashMap<>();
        export.put("standard", "DPDP_ACT_2023_DATA_EXPORT");
        export.put("exportedAt", LocalDateTime.now().toString());

        Map<String, Object> account = new LinkedHashMap<>();
        account.put("id", user.getId());
        account.put("email", user.getEmail());
        account.put("firstName", user.getFirstName());
        account.put("lastName", user.getLastName());
        account.put("phoneNumber", user.getPhoneNumber());
        account.put("role", user.getRole().name());
        account.put("status", user.getStatus().name());
        account.put("emailVerified", user.isEmailVerified());
        account.put("totpEnabled", user.isTotpEnabled());
        account.put("createdAt", user.getCreatedAt());
        export.put("account", account);

        export.put("consents", getOrCreateConsent(userId));

        patientRepo.findByUserId(userId).ifPresent(p -> {
            Map<String, Object> prof = new LinkedHashMap<>();
            prof.put("gender", p.getGender());
            prof.put("dateOfBirth", p.getDateOfBirth());
            prof.put("heightCm", p.getHeightCm());
            prof.put("weightKg", p.getWeightKg());
            prof.put("targetWeightKg", p.getTargetWeightKg());
            prof.put("dietaryPreference", p.getDietaryPreference());
            prof.put("allergies", p.getAllergies());
            prof.put("diagnosedConditions", p.getDiagnosedConditions());
            prof.put("currentSymptoms", p.getCurrentSymptoms());
            export.put("patientProfile", prof);
        });

        List<LaboratoryReport> reports = labReportRepo.findByPatientUserIdOrderByReportDateDesc(userId);
        List<Map<String, Object>> reportList = new ArrayList<>();
        for (LaboratoryReport r : reports) {
            Map<String, Object> rm = new LinkedHashMap<>();
            rm.put("report", r);
            rm.put("values", labValueRepo.findByReportId(r.getId()));
            reportList.add(rm);
        }
        export.put("laboratoryReports", reportList);

        LocalDate today = LocalDate.now();
        export.put("foodLogs", foodLogRepo.findByPatientUserIdAndLogDateBetweenOrderByLogDateAscLogTimeAsc(
            userId, today.minusYears(5), today.plusDays(1)));
        export.put("waterLogs", waterLogRepo.findByPatientUserIdAndLogDateBetweenOrderByLogDateAscLogTimeAsc(
            userId, today.minusYears(5), today.plusDays(1)));
        export.put("progressRecords", progressRepo.findByPatientUserIdOrderByRecordDateDesc(userId));
        export.put("measurements", measurementRepo.findByPatientUserIdOrderByMeasurementDateDesc(userId));
        export.put("dietPlans", dietPlanRepo.findByPatientUserIdOrderByCreatedAtDesc(userId));

        auditService.log(userId, "DPDP_DATA_EXPORT", "USER", userId, "Exported personal & clinical data bundle");
        return export;
    }

    @Transactional
    public Map<String, Object> erasePersonalData(Long userId, String reason) {
        User user = userRepo.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User", userId));

        LocalDate today = LocalDate.now();
        foodLogRepo.deleteAll(foodLogRepo.findByPatientUserIdAndLogDateBetweenOrderByLogDateAscLogTimeAsc(
            userId, today.minusYears(10), today.plusDays(1)));
        waterLogRepo.deleteAll(waterLogRepo.findByPatientUserIdAndLogDateBetweenOrderByLogDateAscLogTimeAsc(
            userId, today.minusYears(10), today.plusDays(1)));
        progressRepo.deleteAll(progressRepo.findByPatientUserIdOrderByRecordDateDesc(userId));
        measurementRepo.deleteAll(measurementRepo.findByPatientUserIdOrderByMeasurementDateDesc(userId));
        favoriteFoodRepo.deleteAll(favoriteFoodRepo.findByUserIdOrderByCreatedAtDesc(userId));
        consentRepo.findByUserId(userId).ifPresent(consentRepo::delete);

        for (LaboratoryReport report : labReportRepo.findByPatientUserIdOrderByReportDateDesc(userId)) {
            labValueRepo.deleteAll(labValueRepo.findByReportId(report.getId()));
            labReportRepo.delete(report);
        }

        if (chatMessageRepo != null) {
            chatMessageRepo.deleteAll(chatMessageRepo.findByPatientUserId(userId));
        }
        if (appointmentRepo != null) {
            appointmentRepo.deleteAll(appointmentRepo.findByPatientUserIdOrderByAppointmentDateDesc(userId));
        }
        if (clinicalInstructionRepo != null) {
            clinicalInstructionRepo.deleteAll(clinicalInstructionRepo.findByPatientUserIdOrderByCreatedAtDesc(userId));
        }
        if (medicalReportRepo != null) {
            medicalReportRepo.deleteAll(medicalReportRepo.findByPatientUserIdOrderByReportDateDesc(userId));
        }
        if (medicalHistoryRepo != null) {
            medicalHistoryRepo.deleteAll(medicalHistoryRepo.findByPatientUserIdOrderByDiagnosisDateDesc(userId));
        }
        if (consultationRepo != null) {
            consultationRepo.deleteAll(consultationRepo.findByPatientUserIdOrderByConsultationDateDesc(userId));
        }

        patientRepo.findByUserId(userId).ifPresent((PatientProfile p) -> {
            p.setAllergies(null);
            p.setDiagnosedConditions(null);
            p.setCurrentSymptoms(null);
            p.setDietaryRestrictions(null);
            p.setAddress(null);
            p.setEmergencyContactName(null);
            p.setEmergencyContactPhone(null);
            patientRepo.save(p);
        });

        user.setEmail("deleted+" + user.getId() + "@anonymized.nutrisphere.local");
        user.setFirstName("Deleted");
        user.setLastName("User");
        user.setPhoneNumber(null);
        user.setProfileImageUrl(null);
        user.setRefreshToken(null);
        user.setPasswordResetToken(null);
        user.setEmailVerifyToken(null);
        user.setTotpSecret(null);
        user.setTotpEnabled(false);
        user.setDeletedAt(LocalDateTime.now());
        user.setAnonymized(true);
        user.setStatus(com.nutrisphere.common.enums.Status.SUSPENDED);
        userRepo.save(user);

        auditService.log(userId, "DPDP_ERASURE", "USER", userId,
            "Account anonymized & clinical logs erased under DPDP Act 2023. Reason: " + (reason != null ? reason : "User request"));

        return Map.of(
            "erased", true,
            "userId", userId,
            "deletedAt", user.getDeletedAt().toString(),
            "message", "Your personal identifiers and clinical records have been erased/anonymized."
        );
    }
}
