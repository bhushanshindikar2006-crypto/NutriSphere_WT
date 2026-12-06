package com.nutrisphere.notification;

import com.nutrisphere.admin.PlatformConfig;
import com.nutrisphere.admin.PlatformConfigRepository;
import com.nutrisphere.assignment.DietitianPatient;
import com.nutrisphere.assignment.DietitianPatientRepository;
import com.nutrisphere.common.enums.Status;
import com.nutrisphere.medical.laboratory.LaboratoryReport;
import com.nutrisphere.medical.laboratory.LaboratoryReportRepository;
import com.nutrisphere.medical.laboratory.LaboratoryValue;
import com.nutrisphere.medical.laboratory.LaboratoryValueRepository;
import com.nutrisphere.nutrition.dietplan.DietPlan;
import com.nutrisphere.nutrition.dietplan.DietPlanMeal;
import com.nutrisphere.nutrition.dietplan.DietPlanMealRepository;
import com.nutrisphere.nutrition.dietplan.DietPlanRepository;
import com.nutrisphere.nutrition.dietplan.DietPlanStatus;
import com.nutrisphere.nutrition.hydration.WaterLogRepository;
import com.nutrisphere.nutrition.logging.FoodLog;
import com.nutrisphere.nutrition.logging.FoodLogRepository;
import com.nutrisphere.nutrition.progress.MeasurementRepository;
import com.nutrisphere.nutrition.progress.PatientMeasurement;
import com.nutrisphere.patient.PatientProfile;
import com.nutrisphere.patient.PatientRepository;
import com.nutrisphere.privacy.UserConsent;
import com.nutrisphere.privacy.UserConsentRepository;
import com.nutrisphere.user.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.*;

@Component
@RequiredArgsConstructor
@Slf4j
public class ReminderAndReassessmentScheduler {

    private final PatientRepository patientRepo;
    private final DietPlanRepository dietPlanRepo;
    private final DietPlanMealRepository dietPlanMealRepo;
    private final FoodLogRepository foodLogRepo;
    private final WaterLogRepository waterLogRepo;
    private final MeasurementRepository measurementRepo;
    private final LaboratoryReportRepository labReportRepo;
    private final LaboratoryValueRepository labValueRepo;
    private final DietitianPatientRepository dietitianPatientRepo;
    private final UserConsentRepository consentRepo;
    private final PlatformConfigRepository configRepo;
    private final NotificationService notificationService;
    private final EmailService emailService;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private NotificationRepository notificationRepo;

    /**
     * Runs at 08:00, 13:00, 19:00 IST to remind active patients about meal logging & hydration.
     */
    @Scheduled(cron = "0 0 8,13,19 * * *", zone = "Asia/Kolkata")
    @Transactional
    public int runMealAndHydrationReminders() {
        if (!"true".equalsIgnoreCase(getConfigValue("reminders.meal_time_enabled", "true"))) {
            return 0;
        }
        double waterGoal = parseDoubleConfig("reminders.water_goal_ml_default", 2500.0);
        LocalDate today = LocalDate.now();
        int sentCount = 0;

        for (PatientProfile profile : patientRepo.findByUserStatusAndUserAnonymizedFalse(Status.ACTIVE)) {
            User user = profile.getUser();
            if (user == null || user.getStatus() != Status.ACTIVE || user.isAnonymized()) continue;

            Double waterMl = waterLogRepo.sumAmountForDate(user.getId(), today);
            List<FoodLog> todayFoods = foodLogRepo.findByPatientUserIdAndLogDateOrderByLogTime(user.getId(), today);
            long eatenPlanMeals = 0;
            List<DietPlan> approvedPlans = dietPlanRepo.findByPatientUserIdAndStatusOrderByCreatedAtDesc(user.getId(), DietPlanStatus.APPROVED);
            if (!approvedPlans.isEmpty()) {
                eatenPlanMeals = dietPlanMealRepo.findByDietPlanIdAndPlanDateOrderBySortOrder(approvedPlans.get(0).getId(), today)
                    .stream().filter(DietPlanMeal::isEaten).count();
            }

            long totalTrackedToday = todayFoods.size() + eatenPlanMeals;
            if (totalTrackedToday == 0 || (waterMl != null && waterMl < waterGoal * 0.5)) {
                String msg = String.format(Locale.US,
                    "Reminder: Please log today's meals (%d tracked so far) and hydration (%.0f / %.0f ml).",
                    totalTrackedToday, waterMl != null ? waterMl : 0.0, waterGoal);
                notificationService.send(user.getId(), NotificationType.FOOD_LOG_REMINDER,
                    "Daily Meal & Hydration Check-In", msg, "REMINDER", null);

                boolean allowEmail = consentRepo.findByUserId(user.getId())
                    .map(UserConsent::isAllowEmailReminders)
                    .orElse(true);
                if (allowEmail && user.isEmailVerified()) {
                    emailService.sendClinicalReminder(user.getEmail(),
                        "NutriSphere: Daily Meal & Hydration Check-In",
                        "Hi " + user.getFirstName() + ",\n\n" + msg + "\n\nStay consistent with your care plan.");
                }
                sentCount++;
            }
        }
        log.info("Scheduled meal/hydration reminders processed: {} notifications", sentCount);
        return sentCount;
    }

    /**
     * Weekly progress report sent every Monday at 09:00 IST to both patient and assigned dietitian.
     */
    @Scheduled(cron = "0 0 9 * * MON", zone = "Asia/Kolkata")
    @Transactional
    public int runWeeklyProgressReports() {
        LocalDate end = LocalDate.now().minusDays(1);
        LocalDate start = end.minusDays(6);
        int sentCount = 0;

        for (PatientProfile profile : patientRepo.findByUserStatusAndUserAnonymizedFalse(Status.ACTIVE)) {
            User user = profile.getUser();
            if (user == null || user.getStatus() != Status.ACTIVE || user.isAnonymized()) continue;

            List<FoodLog> logs = foodLogRepo.findByPatientUserIdAndLogDateBetweenOrderByLogDateAscLogTimeAsc(
                user.getId(), start, end);
            Double weekWater = waterLogRepo.sumAmountBetweenDates(user.getId(), start, end);
            double totalCals = logs.stream().mapToDouble(f -> f.getCalories() != null ? f.getCalories() : 0.0).sum();
            Set<LocalDate> activeDates = logs.stream().map(FoodLog::getLogDate).filter(Objects::nonNull).collect(java.util.stream.Collectors.toSet());
            List<DietPlan> approved = dietPlanRepo.findByPatientUserIdAndStatusOrderByCreatedAtDesc(user.getId(), DietPlanStatus.APPROVED);
            if (!approved.isEmpty()) {
                dietPlanMealRepo.findByDietPlanIdAndPlanDateBetweenOrderByPlanDateAscSortOrderAsc(approved.get(0).getId(), start, end)
                    .stream().filter(DietPlanMeal::isEaten).map(DietPlanMeal::getPlanDate).filter(Objects::nonNull)
                    .forEach(activeDates::add);
            }
            long loggedDays = activeDates.size();

            String summary = String.format(Locale.US,
                "Weekly Summary (%s to %s) for %s: %d active logging days, avg %.0f kcal/active day, %.0f ml hydration total.",
                start, end, user.getFullName(), loggedDays,
                loggedDays > 0 ? totalCals / loggedDays : 0.0,
                weekWater != null ? weekWater : 0.0);

            notificationService.send(user.getId(), NotificationType.GENERAL,
                "Your Weekly Nutrition Progress Report", summary, "WEEKLY_REPORT", null);
            sentCount++;

            List<DietitianPatient> dietitians = dietitianPatientRepo.findByPatientUserIdAndActiveTrue(user.getId());
            for (DietitianPatient dp : dietitians) {
                notificationService.send(dp.getDietitianUserId(), NotificationType.GENERAL,
                    "Weekly Patient Report: " + user.getFullName(), summary, "PATIENT", user.getId());
                sentCount++;
            }
        }
        log.info("Weekly progress reports sent: {}", sentCount);
        return sentCount;
    }

    /**
     * Reassessment trigger evaluation: checks low adherence, new abnormal confirmed lab reports, and significant weight shift.
     */
    @Scheduled(cron = "0 30 * * * *", zone = "Asia/Kolkata")
    @Transactional
    public int runReassessmentTriggers() {
        double adherenceThreshold = parseDoubleConfig("reassessment.low_adherence_threshold_pct", 60.0);
        double weightPctThreshold = parseDoubleConfig("reassessment.weight_change_pct_threshold", 3.0);
        LocalDate today = LocalDate.now();
        LocalDate weekAgo = today.minusDays(6);
        int triggersFired = 0;

        for (PatientProfile profile : patientRepo.findByUserStatusAndUserAnonymizedFalse(Status.ACTIVE)) {
            User user = profile.getUser();
            if (user == null || user.getStatus() != Status.ACTIVE || user.isAnonymized()) continue;

            // Avoid hourly alert spam if an adherence reassessment alert was sent in the past 24 hours
            if (notificationRepo != null && notificationRepo.existsByUserIdAndTypeAndCreatedAtAfter(
                    user.getId(), NotificationType.ADHERENCE_ALERT, java.time.LocalDateTime.now().minusHours(24))) {
                continue;
            }

            List<String> reasons = new ArrayList<>();

            // 1) Low adherence check against active APPROVED plan
            List<DietPlan> approved = dietPlanRepo.findByPatientUserIdAndStatusOrderByCreatedAtDesc(
                user.getId(), DietPlanStatus.APPROVED);
            if (!approved.isEmpty()) {
                Long planId = approved.get(0).getId();
                List<DietPlanMeal> scheduledMeals = dietPlanMealRepo
                    .findByDietPlanIdAndPlanDateBetweenOrderByPlanDateAscSortOrderAsc(planId, weekAgo, today)
                    .stream().filter(m -> m.getPlanDate() == null || !m.getPlanDate().isAfter(today)).toList();
                if (!scheduledMeals.isEmpty()) {
                    long completed = scheduledMeals.stream().filter(DietPlanMeal::isEaten).count();
                    double pct = (completed * 100.0) / scheduledMeals.size();
                    if (pct < adherenceThreshold) {
                        reasons.add(String.format(Locale.US, "Low 7-day meal adherence (%.0f%% < %.0f%%)", pct, adherenceThreshold));
                    }
                }
            }

            // 2) Newly confirmed abnormal lab report in last 7 days
            List<LaboratoryReport> reports = labReportRepo.findByPatientUserIdOrderByReportDateDesc(user.getId());
            if (!reports.isEmpty()) {
                LaboratoryReport latest = reports.get(0);
                if (latest.getReportDate() != null && !latest.getReportDate().isBefore(weekAgo)) {
                    long abnormal = labValueRepo.findByReportId(latest.getId()).stream()
                        .filter(LaboratoryValue::isConfirmed)
                        .filter(v -> v.getAbnormalityStatus() != null && !"NORMAL".equalsIgnoreCase(v.getAbnormalityStatus()))
                        .count();
                    if (abnormal > 0) {
                        reasons.add(abnormal + " confirmed abnormal biomarker(s) on recent lab panel");
                    }
                }
            }

            // 3) Weight change >= threshold between latest two weigh-ins
            List<PatientMeasurement> weights = measurementRepo.findByPatientUserIdOrderByMeasurementDateDesc(user.getId())
                .stream().filter(m -> m.getWeightKg() != null && m.getWeightKg() > 0).toList();
            if (weights.size() >= 2) {
                double wLatest = weights.get(0).getWeightKg();
                double wPrev = weights.get(1).getWeightKg();
                double pctDelta = Math.abs((wLatest - wPrev) / wPrev) * 100.0;
                if (pctDelta >= weightPctThreshold) {
                    reasons.add(String.format(Locale.US, "Weight shift %.1f%% (%.1f -> %.1f kg)", pctDelta, wPrev, wLatest));
                }
            }

            if (!reasons.isEmpty()) {
                String message = "Reassessment recommended for " + user.getFullName() + ": " + String.join("; ", reasons);
                notificationService.send(user.getId(), NotificationType.ADHERENCE_ALERT,
                    "Nutrition Plan Reassessment Triggered", message, "REASSESSMENT", user.getId());
                for (DietitianPatient dp : dietitianPatientRepo.findByPatientUserIdAndActiveTrue(user.getId())) {
                    notificationService.send(dp.getDietitianUserId(), NotificationType.ADHERENCE_ALERT,
                        "Patient Reassessment Alert: " + user.getFullName(), message, "PATIENT", user.getId());
                }
                triggersFired++;
            }
        }
        return triggersFired;
    }

    private String getConfigValue(String key, String fallback) {
        return configRepo.findById(key).map(PlatformConfig::getConfigValue).orElse(fallback);
    }

    private double parseDoubleConfig(String key, double fallback) {
        try {
            return Double.parseDouble(getConfigValue(key, String.valueOf(fallback)));
        } catch (Exception e) {
            return fallback;
        }
    }
}
