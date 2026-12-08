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
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.nutrition.assessment.AssessmentRepository assessmentRepo;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.nutrition.requirements.RequirementRepository requirementRepo;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.intelligence.digitaltwin.DigitalTwinRepository digitalTwinRepo;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.medical.condition.PatientConditionRepository patientConditionRepo;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.intelligence.reality.RealityScoreRepository realityScoreRepo;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.intelligence.adaptive.AdaptiveRecommendationRepository adaptiveRepo;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.intelligence.adherence.AdherenceBarrierRepository barrierRepo;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.intelligence.homefood.HomeFoodInventoryRepository homeFoodRepo;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.nutrition.logging.MealDeviationRepository deviationRepo;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.hotel.order.HotelOrderRepository hotelOrderRepo;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.notification.NotificationRepository notificationRepo;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.file.FileStoredRepository fileStoredRepo;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.assignment.DoctorPatientRepository doctorPatientRepo;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.assignment.DietitianPatientRepository dietitianPatientRepo;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.clinical.assessment.PatientHealthAssessmentRepository unifiedAssessmentRepo;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.nutrition.dietplan.DietPlanMealRepository dietPlanMealRepo;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.nutrition.dietplan.MealItemRepository mealItemRepo;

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

    public void assertAiProcessingAllowed(Long patientUserId) {
        if (patientUserId == null) return;
        UserConsent consent = consentRepo.findByUserId(patientUserId).orElse(null);
        if (consent != null && !consent.isAllowAiProcessing()) {
            throw new ForbiddenException("Patient has disabled AI processing consent under DPDP privacy controls.");
        }
    }

    public boolean isHotelLogSharingAllowed(Long patientUserId) {
        if (patientUserId == null) return false;
        UserConsent consent = consentRepo.findByUserId(patientUserId).orElse(null);
        return consent != null && consent.isShareLogsWithHotel();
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
        if (deviationRepo != null) {
            deviationRepo.deleteAll(deviationRepo.findByPatientUserIdOrderByDeviationDateDesc(userId));
        }
        if (realityScoreRepo != null) {
            realityScoreRepo.deleteAll(realityScoreRepo.findByPatientUserIdOrderByCreatedAtDesc(userId));
        }
        if (adaptiveRepo != null) {
            adaptiveRepo.deleteAll(adaptiveRepo.findByPatientUserIdOrderByCreatedAtDesc(userId));
        }
        var plansToErase = dietPlanRepo.findByPatientUserIdOrderByCreatedAtDesc(userId);
        for (var plan : plansToErase) {
            if (dietPlanMealRepo != null) {
                var planMeals = dietPlanMealRepo.findByDietPlanIdOrderByPlanDateAscSortOrderAsc(plan.getId());
                if (!planMeals.isEmpty()) {
                    if (mealItemRepo != null) {
                        var mealIds = planMeals.stream().map(com.nutrisphere.nutrition.dietplan.DietPlanMeal::getId).toList();
                        var items = mealItemRepo.findByDietPlanMealIdIn(mealIds);
                        if (!items.isEmpty()) {
                            mealItemRepo.deleteAllInBatch(items);
                        }
                    }
                    dietPlanMealRepo.deleteAllInBatch(planMeals);
                }
            }
        }
        if (!plansToErase.isEmpty()) {
            dietPlanRepo.deleteAllInBatch(plansToErase);
        }
        if (assessmentRepo != null) {
            assessmentRepo.deleteAll(assessmentRepo.findByPatientUserIdOrderByAssessmentDateDesc(userId));
        }
        if (unifiedAssessmentRepo != null) {
            unifiedAssessmentRepo.deleteAll(unifiedAssessmentRepo.findByPatientUserIdOrderByCreatedAtDesc(userId));
        }
        if (requirementRepo != null) {
            requirementRepo.deleteAll(requirementRepo.findByPatientUserIdOrderByCreatedAtDesc(userId));
        }
        if (digitalTwinRepo != null) {
            digitalTwinRepo.findByPatientUserId(userId).ifPresent(digitalTwinRepo::delete);
        }
        if (patientConditionRepo != null) {
            patientConditionRepo.deleteAll(patientConditionRepo.findByPatientUserId(userId));
        }
        if (barrierRepo != null) {
            barrierRepo.deleteAll(barrierRepo.findByPatientUserIdOrderByBarrierDateDesc(userId));
        }
        if (homeFoodRepo != null) {
            homeFoodRepo.deleteAll(homeFoodRepo.findByPatientUserIdAndAvailableTrue(userId));
        }
        if (hotelOrderRepo != null) {
            for (var order : hotelOrderRepo.findByPatientUserIdOrderByCreatedAtDesc(userId)) {
                order.setDeliveryAddress("REDACTED");
                order.setSpecialInstructions(null);
                order.setNotes("Anonymized under DPDP erasure");
                hotelOrderRepo.save(order);
            }
        }
        if (notificationRepo != null) {
            notificationRepo.deleteAll(notificationRepo.findByUserIdOrderByCreatedAtDesc(
                userId, org.springframework.data.domain.PageRequest.of(0, 500)).getContent());
        }
        if (doctorPatientRepo != null) {
            doctorPatientRepo.deleteAll(doctorPatientRepo.findByPatientUserIdAndActiveTrue(userId));
        }
        if (dietitianPatientRepo != null) {
            dietitianPatientRepo.deleteAll(dietitianPatientRepo.findByPatientUserIdAndActiveTrue(userId));
        }
        if (fileStoredRepo != null) {
            for (var sf : fileStoredRepo.findByUploaderUserId(userId)) {
                try {
                    if (sf.getFilePath() != null) {
                        java.nio.file.Files.deleteIfExists(java.nio.file.Path.of(sf.getFilePath()));
                    }
                } catch (Exception ignored) {}
                fileStoredRepo.delete(sf);
            }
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
        user.setTokenVersion(user.getTokenVersion() + 1);
        userRepo.save(user);

        String safeReason = reason != null ? reason.trim() : "User request";
        if (safeReason.length() > 350) {
            safeReason = safeReason.substring(0, 350);
        }
        auditService.log(userId, "DPDP_ERASURE", "USER", userId,
            "Account anonymized & clinical logs erased under DPDP Act 2023. Reason: " + safeReason);

        return Map.of(
            "erased", true,
            "userId", userId,
            "deletedAt", user.getDeletedAt().toString(),
            "message", "Your personal identifiers and clinical records have been erased/anonymized."
        );
    }
}
