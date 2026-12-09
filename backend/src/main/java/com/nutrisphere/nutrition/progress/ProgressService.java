package com.nutrisphere.nutrition.progress;

import com.nutrisphere.common.enums.Gender;
import com.nutrisphere.exception.ForbiddenException;
import com.nutrisphere.exception.ResourceNotFoundException;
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
import com.nutrisphere.user.Role;
import com.nutrisphere.user.User;
import com.nutrisphere.user.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ProgressService {
    private final MeasurementRepository measurementRepo;
    private final ProgressRepository progressRepo;
    private DietPlanRepository planRepo;
    private DietPlanMealRepository mealRepo;
    private MealItemRepository mealItemRepo;
    private FoodLogRepository foodLogRepo;
    private WaterLogRepository waterLogRepo;
    private PatientRepository patientProfileRepo;
    private RequirementRepository requirementRepo;
    private UserRepository userRepo;
    private DailyMealReviewRepository dailyReviewRepo;

    public ProgressService(MeasurementRepository measurementRepo, ProgressRepository progressRepo) {
        this.measurementRepo = measurementRepo;
        this.progressRepo = progressRepo;
    }

    @Autowired
    public ProgressService(
            MeasurementRepository measurementRepo,
            ProgressRepository progressRepo,
            DietPlanRepository planRepo,
            DietPlanMealRepository mealRepo,
            MealItemRepository mealItemRepo,
            FoodLogRepository foodLogRepo,
            WaterLogRepository waterLogRepo,
            PatientRepository patientProfileRepo,
            RequirementRepository requirementRepo,
            UserRepository userRepo,
            @Autowired(required = false) DailyMealReviewRepository dailyReviewRepo) {
        this.measurementRepo = measurementRepo;
        this.progressRepo = progressRepo;
        this.planRepo = planRepo;
        this.mealRepo = mealRepo;
        this.mealItemRepo = mealItemRepo;
        this.foodLogRepo = foodLogRepo;
        this.waterLogRepo = waterLogRepo;
        this.patientProfileRepo = patientProfileRepo;
        this.requirementRepo = requirementRepo;
        this.userRepo = userRepo;
        this.dailyReviewRepo = dailyReviewRepo;
    }

    @Transactional
    public MeasurementResponse recordMeasurement(Long currentUserId, MeasurementRequest req) {
        Long targetPatientId = req.getPatientUserId() != null ? req.getPatientUserId() : currentUserId;
        LocalDate date = req.getMeasurementDate() != null ? req.getMeasurementDate() : LocalDate.now();

        PatientMeasurement m = PatientMeasurement.builder()
                .patientUserId(targetPatientId)
                .measuredByUserId(currentUserId)
                .measurementDate(date)
                .weightKg(req.getWeightKg())
                .heightCm(req.getHeightCm())
                .waistCm(req.getWaistCm())
                .hipCm(req.getHipCm())
                .bodyFatPercent(req.getBodyFatPercent())
                .muscleMassKg(req.getMuscleMassKg())
                .notes(req.getNotes())
                .build();

        Double height = req.getHeightCm();
        if ((height == null || height <= 0) && patientProfileRepo != null) {
            height = patientProfileRepo.findByUserId(targetPatientId).map(PatientProfile::getHeightCm).orElse(null);
            if (height != null) {
                m.setHeightCm(height);
            }
        }

        if (height != null && height > 0 && req.getWeightKg() != null && req.getWeightKg() > 0) {
            double h = height / 100.0;
            m.setBmi(Math.round((req.getWeightKg() / (h * h)) * 10.0) / 10.0);
        }

        PatientMeasurement saved = measurementRepo.save(m);

        // Also update baseline weight in profile if this is the newest measurement
        if (patientProfileRepo != null && req.getWeightKg() != null && req.getWeightKg() > 0) {
            patientProfileRepo.findByUserId(targetPatientId).ifPresent(p -> {
                p.setWeightKg(req.getWeightKg());
                patientProfileRepo.save(p);
            });
        }

        return toMeasurementResponse(saved);
    }

    @Transactional(readOnly = true)
    public Long getMeasurementPatientUserId(Long id) {
        return measurementRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("PatientMeasurement", id))
                .getPatientUserId();
    }

    @Transactional
    public MeasurementResponse updateMeasurement(Long id, Long currentUserId, MeasurementRequest req) {
        PatientMeasurement m = measurementRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("PatientMeasurement", id));

        if (userRepo != null) {
            User caller = userRepo.findById(currentUserId)
                    .orElseThrow(() -> new ResourceNotFoundException("User", currentUserId));
            if (caller.getRole() == Role.PATIENT && !m.getPatientUserId().equals(currentUserId)) {
                throw new ForbiddenException("Cannot edit another patient's measurement entry");
            }
        }

        if (req.getMeasurementDate() != null) m.setMeasurementDate(req.getMeasurementDate());
        if (req.getWeightKg() != null) m.setWeightKg(req.getWeightKg());
        if (req.getHeightCm() != null) m.setHeightCm(req.getHeightCm());
        if (req.getWaistCm() != null) m.setWaistCm(req.getWaistCm());
        if (req.getHipCm() != null) m.setHipCm(req.getHipCm());
        if (req.getBodyFatPercent() != null) m.setBodyFatPercent(req.getBodyFatPercent());
        if (req.getMuscleMassKg() != null) m.setMuscleMassKg(req.getMuscleMassKg());
        if (req.getNotes() != null) m.setNotes(req.getNotes());

        Double height = m.getHeightCm();
        if ((height == null || height <= 0) && patientProfileRepo != null) {
            height = patientProfileRepo.findByUserId(m.getPatientUserId()).map(PatientProfile::getHeightCm).orElse(null);
            if (height != null) m.setHeightCm(height);
        }
        if (height != null && height > 0 && m.getWeightKg() != null && m.getWeightKg() > 0) {
            double h = height / 100.0;
            m.setBmi(Math.round((m.getWeightKg() / (h * h)) * 10.0) / 10.0);
        }

        return toMeasurementResponse(measurementRepo.save(m));
    }

    @Transactional
    public void deleteMeasurement(Long id, Long currentUserId) {
        PatientMeasurement m = measurementRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("PatientMeasurement", id));

        if (userRepo != null) {
            User caller = userRepo.findById(currentUserId)
                    .orElseThrow(() -> new ResourceNotFoundException("User", currentUserId));
            if (caller.getRole() == Role.PATIENT && !m.getPatientUserId().equals(currentUserId)) {
                throw new ForbiddenException("Cannot delete another patient's measurement entry");
            }
        }
        measurementRepo.delete(m);
    }

    public List<MeasurementResponse> getMeasurements(Long patientUserId) {
        return measurementRepo.findByPatientUserIdOrderByMeasurementDateDesc(patientUserId)
                .stream().map(this::toMeasurementResponse).collect(Collectors.toList());
    }

    public List<ProgressResponse> getProgress(Long patientUserId) {
        return progressRepo.findByPatientUserIdOrderByRecordDateDesc(patientUserId)
                .stream().map(this::toProgressResponse).collect(Collectors.toList());
    }

    /**
     * Master analytics calculation engine for the My Progress Dashboard.
     */
    public ProgressAnalyticsResponse getAnalytics(Long patientUserId, LocalDate inputStartDate, LocalDate inputEndDate) {
        LocalDate today = LocalDate.now();
        LocalDate resolvedEnd = inputEndDate != null ? inputEndDate : today;
        LocalDate resolvedStart = inputStartDate != null ? inputStartDate : resolvedEnd.minusDays(29);
        if (resolvedStart.isAfter(resolvedEnd)) {
            LocalDate tmp = resolvedStart;
            resolvedStart = resolvedEnd;
            resolvedEnd = tmp;
        }

        final LocalDate effStart = resolvedStart;
        final LocalDate effEnd = resolvedEnd;

        int periodDays = (int) ChronoUnit.DAYS.between(effStart, effEnd) + 1;
        LocalDate prevStart = effStart.minusDays(periodDays);
        LocalDate prevEnd = effStart.minusDays(1);

        // 1. Gather Prescribed Targets & Profile
        PatientProfile prof = patientProfileRepo != null ? patientProfileRepo.findByUserId(patientUserId).orElse(null) : null;
        NutritionRequirement req = requirementRepo != null ? requirementRepo.findFirstByPatientUserIdAndActiveTrue(patientUserId).orElse(null) : null;

        DietPlan plan = null;
        if (planRepo != null) {
            plan = planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.APPROVED)
                    .or(() -> planRepo.findByPatientUserIdAndStatus(patientUserId, DietPlanStatus.APPROVED))
                    .orElse(null);
        }

        Double targetCal = plan != null && plan.getTargetCalories() != null && plan.getTargetCalories() > 0
                ? plan.getTargetCalories()
                : (req != null && req.getCaloriesTarget() != null && req.getCaloriesTarget() > 0
                ? req.getCaloriesTarget()
                : (prof != null && prof.getTargetDailyCalories() != null && prof.getTargetDailyCalories() > 0 ? prof.getTargetDailyCalories() : null));

        Double targetProtein = plan != null && plan.getTargetProteinG() != null && plan.getTargetProteinG() > 0
                ? plan.getTargetProteinG()
                : (req != null && req.getProteinGTarget() != null && req.getProteinGTarget() > 0 ? req.getProteinGTarget() : null);

        Double targetCarbs = plan != null && plan.getTargetCarbsG() != null && plan.getTargetCarbsG() > 0
                ? plan.getTargetCarbsG()
                : (req != null && req.getCarbsGTarget() != null && req.getCarbsGTarget() > 0 ? req.getCarbsGTarget() : null);

        Double targetFat = plan != null && plan.getTargetFatG() != null && plan.getTargetFatG() > 0
                ? plan.getTargetFatG()
                : (req != null && req.getFatGTarget() != null && req.getFatGTarget() > 0 ? req.getFatGTarget() : null);

        Double targetFiber = plan != null && plan.getTargetFiberG() != null && plan.getTargetFiberG() > 0
                ? plan.getTargetFiberG()
                : (req != null && req.getFiberGTarget() != null && req.getFiberGTarget() > 0 ? req.getFiberGTarget() : null);

        Double targetWater = plan != null && plan.getTargetWaterMl() != null && plan.getTargetWaterMl() > 0
                ? plan.getTargetWaterMl()
                : (prof != null && prof.getTargetDailyWaterMl() != null && prof.getTargetDailyWaterMl() > 0 ? prof.getTargetDailyWaterMl() : null);

        boolean hasTargets = targetCal != null || targetProtein != null || targetWater != null;

        boolean isMale = prof != null && prof.getGender() == Gender.MALE;
        int ageForRda = (prof != null && prof.getDateOfBirth() != null)
                ? java.time.Period.between(prof.getDateOfBirth(), today).getYears()
                : 30;
        Double targetIron = null;
        Double targetCalcium = null;
        if (prof != null) {
            if (ageForRda >= 19) {
                targetIron = isMale ? 19.0 : (ageForRda <= 50 ? 29.0 : 19.0);
                targetCalcium = ageForRda > 60 ? 1200.0 : 1000.0;
            } else {
                targetIron = isMale ? 22.0 : 30.0;
                targetCalcium = 850.0;
            }
        }
        Double targetWeight = prof != null ? prof.getTargetWeightKg() : null;

        boolean hasActivityLogs = prof != null && prof.getExerciseType() != null && !prof.getExerciseType().isBlank();
        String activitySummary = (prof != null && prof.getActivityLevel() != null)
                ? (hasActivityLogs ? formatActivitySummary(prof)
                    : "Estimated from lifestyle multiplier (" + formatActivitySummary(prof) + "); no exercise logs recorded")
                : "Activity telemetry not recorded";

        // Calculate BMR / TDEE ONLY from recorded patient anthropometrics (never invent weight/height/age defaults)
        boolean hasAnthropometrics = prof != null && prof.getWeightKg() != null && prof.getWeightKg() > 0
                && prof.getHeightCm() != null && prof.getHeightCm() > 0
                && prof.getGender() != null;
        Double bmrVal = null;
        Double tdeeVal = null;
        Double activeBurnVal = null;
        if (hasAnthropometrics) {
            double weightVal = prof.getWeightKg();
            double heightVal = prof.getHeightCm();
            boolean isFemaleVal = prof.getGender() == Gender.FEMALE;
            bmrVal = (double) Math.round((10.0 * weightVal) + (6.25 * heightVal) - (5.0 * ageForRda) + (isFemaleVal ? -161.0 : 5.0));
            double actMultiplier = 1.375;
            if (prof.getActivityLevel() != null) {
                switch (prof.getActivityLevel()) {
                    case SEDENTARY -> actMultiplier = 1.2;
                    case LIGHTLY_ACTIVE -> actMultiplier = 1.375;
                    case MODERATELY_ACTIVE -> actMultiplier = 1.55;
                    case VERY_ACTIVE -> actMultiplier = 1.725;
                    case EXTRA_ACTIVE -> actMultiplier = 1.9;
                }
            }
            tdeeVal = (double) Math.round(bmrVal * actMultiplier);
            activeBurnVal = prof.getActivityLevel() != null ? Math.max(0.0, tdeeVal - bmrVal) : null;
        }

        double effTargetCal = targetCal != null ? targetCal : 0.0;
        double effTargetProt = targetProtein != null ? targetProtein : 0.0;
        double effTargetCarbs = targetCarbs != null ? targetCarbs : 0.0;
        double effTargetFat = targetFat != null ? targetFat : 0.0;
        double effTargetFiber = targetFiber != null ? targetFiber : 0.0;
        double effTargetWater = targetWater != null ? targetWater : 0.0;

        // 2. Fetch Selected Period Records
        List<DietPlanMeal> periodMeals = Collections.emptyList();
        if (mealRepo != null && plan != null) {
            periodMeals = mealRepo.findByDietPlanIdAndPlanDateBetweenOrderByPlanDateAscSortOrderAsc(plan.getId(), effStart, effEnd);
        }
        Map<Long, List<MealItem>> mealItemsByMealId = fetchMealItems(periodMeals);

        List<FoodLog> periodFoodLogs = foodLogRepo != null
                ? foodLogRepo.findByPatientUserIdAndLogDateBetweenOrderByLogDateAscLogTimeAsc(patientUserId, effStart, effEnd)
                : Collections.emptyList();

        List<WaterLog> periodWaterLogs = waterLogRepo != null
                ? waterLogRepo.findByPatientUserIdAndLogDateBetweenOrderByLogDateAscLogTimeAsc(patientUserId, effStart, effEnd)
                : Collections.emptyList();

        List<PatientMeasurement> measurements = measurementRepo.findByPatientUserIdOrderByMeasurementDateDesc(patientUserId);

        // Group by Date for Fast Daily Access
        Map<LocalDate, List<DietPlanMeal>> mealsByDate = periodMeals.stream()
                .filter(m -> m.getPlanDate() != null)
                .collect(Collectors.groupingBy(DietPlanMeal::getPlanDate));

        Map<LocalDate, List<FoodLog>> foodLogsByDate = periodFoodLogs.stream()
                .filter(f -> f.getLogDate() != null)
                .collect(Collectors.groupingBy(FoodLog::getLogDate));

        Map<LocalDate, List<WaterLog>> waterLogsByDate = periodWaterLogs.stream()
                .filter(w -> w.getLogDate() != null)
                .collect(Collectors.groupingBy(WaterLog::getLogDate));

        // 3. Compute Daily Trend Time-Series
        List<ProgressAnalyticsResponse.DailyTrendDto> dailyTrends = new ArrayList<>(periodDays);
        DateTimeFormatter dayLabelFmt = DateTimeFormatter.ofPattern("MMM d");
        DateTimeFormatter weekdayFmt = DateTimeFormatter.ofPattern("EEE");

        int totalScheduledAcrossPeriod = 0;
        int totalEatenAcrossPeriod = 0;
        int totalReplacedAcrossPeriod = 0;
        int totalSkippedAcrossPeriod = 0;
        int totalPendingAcrossPeriod = 0;
        int elapsedScheduledAcrossPeriod = 0;
        int elapsedEatenAcrossPeriod = 0;
        int elapsedDaysCount = 0;

        double sumActualCalories = 0.0;
        double sumActualProtein = 0.0;
        double sumActualCarbs = 0.0;
        double sumActualFat = 0.0;
        double sumActualFiber = 0.0;
        double sumActualWater = 0.0;
        int daysWithFoodData = 0;
        int daysWithWaterData = 0;
        int daysWithNutritionData = 0;

        List<ProgressAnalyticsResponse.HeatmapDayDto> heatmap = new ArrayList<>(periodDays);

        // Category breakdown counters
        int bfScheduled = 0, bfEaten = 0, bfSkipped = 0, bfReplaced = 0, bfPending = 0;
        int luScheduled = 0, luEaten = 0, luSkipped = 0, luReplaced = 0, luPending = 0;
        int dnScheduled = 0, dnEaten = 0, dnSkipped = 0, dnReplaced = 0, dnPending = 0;
        int snScheduled = 0, snEaten = 0, snSkipped = 0, snReplaced = 0, snPending = 0;

        LocalDate cur = effStart;
        while (!cur.isAfter(effEnd)) {
            List<DietPlanMeal> dayMeals = mealsByDate.getOrDefault(cur, Collections.emptyList());
            List<FoodLog> dayFoodLogs = foodLogsByDate.getOrDefault(cur, Collections.emptyList());
            List<WaterLog> dayWaterLogs = waterLogsByDate.getOrDefault(cur, Collections.emptyList());

            int scheduledCount = dayMeals.size();
            int eatenCount = 0;
            int replacedCount = 0;
            int skippedCount = 0;
            int pendingCount = 0;

            double dayCalories = 0.0;
            double dayProtein = 0.0;
            double dayCarbs = 0.0;
            double dayFat = 0.0;
            double dayFiber = 0.0;

            for (DietPlanMeal m : dayMeals) {
                String status = m.getTrackingStatus() != null ? m.getTrackingStatus().toUpperCase() : "PENDING";
                boolean isReplaced = "REPLACED".equals(status);
                boolean isSkipped = "SKIPPED".equals(status);
                boolean isEaten = ("COMPLETED".equals(status) || m.isEaten()) && !isReplaced && !isSkipped;
                boolean isPending = !isEaten && !isReplaced && !isSkipped;

                if (isEaten) eatenCount++;
                else if (isReplaced) replacedCount++;
                else if (isSkipped) skippedCount++;
                else pendingCount++;

                // Track by category
                String type = m.getMealType() != null ? m.getMealType().toUpperCase() : "";
                if ("BREAKFAST".equals(type)) {
                    bfScheduled++;
                    if (isEaten) bfEaten++;
                    else if (isReplaced) bfReplaced++;
                    else if (isSkipped) bfSkipped++;
                    else bfPending++;
                } else if ("LUNCH".equals(type)) {
                    luScheduled++;
                    if (isEaten) luEaten++;
                    else if (isReplaced) luReplaced++;
                    else if (isSkipped) luSkipped++;
                    else luPending++;
                } else if ("DINNER".equals(type)) {
                    dnScheduled++;
                    if (isEaten) dnEaten++;
                    else if (isReplaced) dnReplaced++;
                    else if (isSkipped) dnSkipped++;
                    else dnPending++;
                } else {
                    snScheduled++;
                    if (isEaten) snEaten++;
                    else if (isReplaced) snReplaced++;
                    else if (isSkipped) snSkipped++;
                    else snPending++;
                }

                // Count prescribed meal items strictly when the prescribed meal itself was eaten.
                // Replaced meals are logged separately via FoodLog so planned items are not double-counted or credited on substitution.
                if (isEaten) {
                    List<MealItem> items = mealItemsByMealId.getOrDefault(m.getId(), Collections.emptyList());
                    for (MealItem it : items) {
                        if (it.getCalories() != null) dayCalories += it.getCalories();
                        if (it.getProteinG() != null) dayProtein += it.getProteinG();
                        if (it.getCarbsG() != null) dayCarbs += it.getCarbsG();
                        if (it.getFatG() != null) dayFat += it.getFatG();
                        if (it.getFiberG() != null) dayFiber += it.getFiberG();
                    }
                }
            }

            Set<Long> completedMealIdsForDay = new HashSet<>();
            for (DietPlanMeal m : dayMeals) {
                String st = m.getTrackingStatus() != null ? m.getTrackingStatus().toUpperCase() : "PENDING";
                boolean eaten = ("COMPLETED".equals(st) || m.isEaten()) && !"REPLACED".equals(st) && !"SKIPPED".equals(st);
                if (eaten && m.getId() != null) completedMealIdsForDay.add(m.getId());
            }

            // Additional non-prescribed food: adds to nutrition intake, excluding logs mirroring COMPLETED plan meals
            boolean hasAnyFoodLog = false;
            for (FoodLog fl : dayFoodLogs) {
                if (fl.getDietPlanMealId() != null && completedMealIdsForDay.contains(fl.getDietPlanMealId())) {
                    continue;
                }
                hasAnyFoodLog = true;
                if (fl.getCalories() != null) dayCalories += fl.getCalories();
                if (fl.getProteinG() != null) dayProtein += fl.getProteinG();
                if (fl.getCarbsG() != null) dayCarbs += fl.getCarbsG();
                if (fl.getFatG() != null) dayFat += fl.getFatG();
                if (fl.getFiberG() != null) dayFiber += fl.getFiberG();
            }

            double dayWater = dayWaterLogs.stream()
                    .mapToDouble(w -> w.getAmountMl() != null ? w.getAmountMl() : 0.0)
                    .sum();

            // Iron & Calcium actuals remain null unless tracked via IFCT food composition rows
            Double dayIron = null;
            Double dayCalcium = null;

            Double adherencePct = scheduledCount > 0
                    ? Math.round(((double) eatenCount / scheduledCount) * 1000.0) / 10.0
                    : null;

            totalScheduledAcrossPeriod += scheduledCount;
            totalEatenAcrossPeriod += eatenCount;
            totalReplacedAcrossPeriod += replacedCount;
            totalSkippedAcrossPeriod += skippedCount;
            totalPendingAcrossPeriod += pendingCount;

            boolean isElapsedDate = !cur.isAfter(today);
            if (isElapsedDate) {
                elapsedDaysCount++;
                elapsedScheduledAcrossPeriod += scheduledCount;
                elapsedEatenAcrossPeriod += eatenCount;
            }

            boolean hasDayFood = !completedMealIdsForDay.isEmpty() || hasAnyFoodLog || dayCalories > 0;
            boolean hasDayWater = !dayWaterLogs.isEmpty() || dayWater > 0;
            if (hasDayFood) {
                daysWithFoodData++;
                sumActualCalories += dayCalories;
                sumActualProtein += dayProtein;
                sumActualCarbs += dayCarbs;
                sumActualFat += dayFat;
                sumActualFiber += dayFiber;
            }
            if (hasDayWater) {
                daysWithWaterData++;
                sumActualWater += dayWater;
            }
            if (hasDayFood || hasDayWater) {
                daysWithNutritionData++;
            }

            dailyTrends.add(ProgressAnalyticsResponse.DailyTrendDto.builder()
                    .date(cur)
                    .dayLabel(cur.format(dayLabelFmt))
                    .weekday(cur.format(weekdayFmt))
                    .targetCalories(targetCal != null ? round1(targetCal) : null)
                    .actualCalories(round1(dayCalories))
                    .bmrCalories(bmrVal != null ? round1(bmrVal) : null)
                    .tdeeCalories(tdeeVal != null ? round1(tdeeVal) : null)
                    .activeBurnCalories(activeBurnVal != null ? round1(activeBurnVal) : null)
                    .targetProteinG(targetProtein != null ? round1(targetProtein) : null)
                    .actualProteinG(round1(dayProtein))
                    .targetCarbsG(targetCarbs != null ? round1(targetCarbs) : null)
                    .actualCarbsG(round1(dayCarbs))
                    .targetFatG(targetFat != null ? round1(targetFat) : null)
                    .actualFatG(round1(dayFat))
                    .targetFiberG(targetFiber != null ? round1(targetFiber) : null)
                    .actualFiberG(round1(dayFiber))
                    .targetWaterMl(targetWater != null ? round1(targetWater) : null)
                    .actualWaterMl(round1(dayWater))
                    .targetIronMg(targetIron != null ? round1(targetIron) : null)
                    .actualIronMg(dayIron)
                    .targetCalciumMg(targetCalcium != null ? round1(targetCalcium) : null)
                    .actualCalciumMg(dayCalcium)
                    .mealsScheduled(scheduledCount)
                    .mealsEaten(eatenCount)
                    .mealsReplaced(replacedCount)
                    .mealsSkipped(skippedCount)
                    .mealsPending(pendingCount)
                    .adherencePercent(adherencePct)
                    .build());

            // Build heatmap cell
            String level;
            if (scheduledCount == 0 && dayCalories == 0) level = "REST";
            else if (scheduledCount > 0 && eatenCount == scheduledCount) level = "COMPLETED";
            else if (scheduledCount > 0 && (eatenCount > 0 || replacedCount > 0 || skippedCount > 0)) level = "PARTIAL";
            else if (scheduledCount > 0 && pendingCount == scheduledCount) level = "UNLOGGED";
            else level = "PARTIAL";

            heatmap.add(ProgressAnalyticsResponse.HeatmapDayDto.builder()
                    .date(cur)
                    .scheduled(scheduledCount)
                    .eaten(eatenCount)
                    .skipped(skippedCount)
                    .replaced(replacedCount)
                    .pending(pendingCount)
                    .calories(round1(dayCalories))
                    .waterMl(round1(dayWater))
                    .adherencePercent(adherencePct)
                    .level(level)
                    .build());

            cur = cur.plusDays(1);
        }

        // 4. Compute Overview Statistics for Current Period (dividing by active logged days, excluding future scheduled days)
        double avgDailyCal = daysWithFoodData > 0 ? sumActualCalories / daysWithFoodData : 0.0;
        double avgDailyProt = daysWithFoodData > 0 ? sumActualProtein / daysWithFoodData : 0.0;
        double avgDailyCarb = daysWithFoodData > 0 ? sumActualCarbs / daysWithFoodData : 0.0;
        double avgDailyFat = daysWithFoodData > 0 ? sumActualFat / daysWithFoodData : 0.0;
        double avgDailyFib = daysWithFoodData > 0 ? sumActualFiber / daysWithFoodData : 0.0;
        double avgDailyWat = daysWithWaterData > 0 ? sumActualWater / daysWithWaterData : 0.0;

        Double overallAdherence = elapsedScheduledAcrossPeriod > 0
                ? Double.valueOf(round1(((double) elapsedEatenAcrossPeriod / elapsedScheduledAcrossPeriod) * 100.0))
                : (daysWithNutritionData > 0 ? Double.valueOf(0.0) : null);

        // 5. Compute Previous Equivalent Period Comparison (Strictly when historical data exists)
        Double avgDailyCalPrev = null;
        Double avgDailyProtPrev = null;
        Double adherencePrev = null;
        Double avgDailyWatPrev = null;
        boolean hasPrevData = false;

        if (mealRepo != null && plan != null) {
            List<DietPlanMeal> prevMeals = mealRepo.findByDietPlanIdAndPlanDateBetweenOrderByPlanDateAscSortOrderAsc(plan.getId(), prevStart, prevEnd);
            List<FoodLog> prevLogs = foodLogRepo != null
                    ? foodLogRepo.findByPatientUserIdAndLogDateBetweenOrderByLogDateAscLogTimeAsc(patientUserId, prevStart, prevEnd)
                    : Collections.emptyList();
            List<WaterLog> prevWater = waterLogRepo != null
                    ? waterLogRepo.findByPatientUserIdAndLogDateBetweenOrderByLogDateAscLogTimeAsc(patientUserId, prevStart, prevEnd)
                    : Collections.emptyList();

            int prevScheduled = prevMeals.size();
            Set<Long> prevCompletedIds = new HashSet<>();
            Set<LocalDate> prevFoodDates = new HashSet<>();
            for (DietPlanMeal m : prevMeals) {
                String st = m.getTrackingStatus() != null ? m.getTrackingStatus().toUpperCase() : "";
                if (("COMPLETED".equals(st) || m.isEaten()) && !"REPLACED".equals(st) && !"SKIPPED".equals(st)) {
                    if (m.getId() != null) prevCompletedIds.add(m.getId());
                    if (m.getPlanDate() != null) prevFoodDates.add(m.getPlanDate());
                }
            }

            if (prevScheduled > 0 || !prevLogs.isEmpty() || !prevWater.isEmpty()) {
                hasPrevData = true;
                if (prevScheduled > 0) {
                    adherencePrev = round1(((double) prevCompletedIds.size() / prevScheduled) * 100.0);
                }

                Map<Long, List<MealItem>> prevMealItems = fetchMealItems(prevMeals);
                double prevTotalCal = 0.0;
                double prevTotalProt = 0.0;
                for (DietPlanMeal m : prevMeals) {
                    if (m.getId() != null && prevCompletedIds.contains(m.getId())) {
                        for (MealItem it : prevMealItems.getOrDefault(m.getId(), Collections.emptyList())) {
                            if (it.getCalories() != null) prevTotalCal += it.getCalories();
                            if (it.getProteinG() != null) prevTotalProt += it.getProteinG();
                        }
                    }
                }
                for (FoodLog fl : prevLogs) {
                    if (fl.getDietPlanMealId() != null && prevCompletedIds.contains(fl.getDietPlanMealId())) {
                        continue;
                    }
                    if (fl.getLogDate() != null) prevFoodDates.add(fl.getLogDate());
                    if (fl.getCalories() != null) prevTotalCal += fl.getCalories();
                    if (fl.getProteinG() != null) prevTotalProt += fl.getProteinG();
                }

                Set<LocalDate> prevWaterDates = prevWater.stream()
                        .filter(w -> w.getLogDate() != null && w.getAmountMl() != null && w.getAmountMl() > 0)
                        .map(WaterLog::getLogDate).collect(Collectors.toSet());
                double prevTotalWat = prevWater.stream()
                        .mapToDouble(w -> w.getAmountMl() != null ? w.getAmountMl() : 0.0)
                        .sum();

                if (!prevFoodDates.isEmpty()) {
                    avgDailyCalPrev = round1(prevTotalCal / prevFoodDates.size());
                    avgDailyProtPrev = round1(prevTotalProt / prevFoodDates.size());
                }
                if (!prevWaterDates.isEmpty()) {
                    avgDailyWatPrev = round1(prevTotalWat / prevWaterDates.size());
                }
            }
        }

        // 6. Weight Analytics
        Double latestWeight = null;
        Double startingWeight = null;
        Double weeklyWeightChange = null;
        Double monthlyWeightChange = null;
        Double periodWeightChange = null;

        if (!measurements.isEmpty()) {
            latestWeight = measurements.get(0).getWeightKg();
            startingWeight = measurements.get(measurements.size() - 1).getWeightKg();

            // Find weight 7 days ago (closest)
            LocalDate weekAgo = today.minusDays(7);
            PatientMeasurement weekEntry = measurements.stream()
                    .filter(m -> !m.getMeasurementDate().isAfter(weekAgo))
                    .findFirst().orElse(null);
            if (weekEntry != null && weekEntry.getWeightKg() != null && latestWeight != null) {
                weeklyWeightChange = round1(latestWeight - weekEntry.getWeightKg());
            }

            // Find weight 30 days ago
            LocalDate monthAgo = today.minusDays(30);
            PatientMeasurement monthEntry = measurements.stream()
                    .filter(m -> !m.getMeasurementDate().isAfter(monthAgo))
                    .findFirst().orElse(null);
            if (monthEntry != null && monthEntry.getWeightKg() != null && latestWeight != null) {
                monthlyWeightChange = round1(latestWeight - monthEntry.getWeightKg());
            }

            // Period change
            PatientMeasurement periodEntry = measurements.stream()
                    .filter(m -> !m.getMeasurementDate().isAfter(effStart))
                    .findFirst().orElse(measurements.get(measurements.size() - 1));
            if (periodEntry != null && periodEntry.getWeightKg() != null && latestWeight != null) {
                periodWeightChange = round1(latestWeight - periodEntry.getWeightKg());
            }
        } else if (prof != null && prof.getWeightKg() != null) {
            latestWeight = prof.getWeightKg();
            startingWeight = prof.getWeightKg();
        }

        List<MeasurementResponse> measurementResponses = measurements.stream()
                .map(this::toMeasurementResponse)
                .collect(Collectors.toList());

        ProgressAnalyticsResponse.WeightAnalyticsDto weightAnalytics = ProgressAnalyticsResponse.WeightAnalyticsDto.builder()
                .currentWeightKg(latestWeight)
                .startingWeightKg(startingWeight)
                .targetWeightKg(targetWeight)
                .weeklyChangeKg(weeklyWeightChange)
                .monthlyChangeKg(monthlyWeightChange)
                .periodChangeKg(periodWeightChange)
                .entries(measurementResponses)
                .build();

        // 7. Meal Adherence Section
        ProgressAnalyticsResponse.AdherenceAnalyticsDto adherenceAnalytics = ProgressAnalyticsResponse.AdherenceAnalyticsDto.builder()
                .totalScheduled(totalScheduledAcrossPeriod)
                .totalEaten(totalEatenAcrossPeriod)
                .totalReplaced(totalReplacedAcrossPeriod)
                .totalSkipped(totalSkippedAcrossPeriod)
                .totalPending(totalPendingAcrossPeriod)
                .overallAdherencePercent(overallAdherence)
                .breakfast(buildMealTypeAdherence("Breakfast", bfScheduled, bfEaten, bfSkipped, bfReplaced, bfPending))
                .lunch(buildMealTypeAdherence("Lunch", luScheduled, luEaten, luSkipped, luReplaced, luPending))
                .dinner(buildMealTypeAdherence("Dinner", dnScheduled, dnEaten, dnSkipped, dnReplaced, dnPending))
                .snacks(buildMealTypeAdherence("Snacks & Additions", snScheduled, snEaten, snSkipped, snReplaced, snPending))
                .weeklyTrend(buildWeeklyAdherence(dailyTrends))
                .monthlyTrend(buildMonthlyAdherence(dailyTrends))
                .heatmap(heatmap)
                .build();

        // 8. Hydration Section
        long daysMeetingWaterTarget = dailyTrends.stream()
                .filter(d -> !d.getDate().isAfter(today))
                .filter(d -> d.getActualWaterMl() != null && d.getTargetWaterMl() != null && d.getTargetWaterMl() > 0 && d.getActualWaterMl() >= d.getTargetWaterMl())
                .count();
        Double waterCompliancePct = elapsedDaysCount > 0 ? round1(((double) daysMeetingWaterTarget / elapsedDaysCount) * 100.0) : null;

        ProgressAnalyticsResponse.HydrationAnalyticsDto hydrationAnalytics = ProgressAnalyticsResponse.HydrationAnalyticsDto.builder()
                .targetWaterMl(targetWater != null ? round1(targetWater) : null)
                .avgDailyWaterMl(round1(avgDailyWat))
                .totalWaterMl(round1(sumActualWater))
                .daysLogged(daysWithWaterData)
                .targetCompliancePercent(waterCompliancePct)
                .weeklyTrend(buildWeeklyHydration(dailyTrends))
                .monthlyTrend(buildMonthlyHydration(dailyTrends))
                .build();

        // 9. Macronutrient Distribution
        double protKcal = avgDailyProt * 4.0;
        double carbKcal = avgDailyCarb * 4.0;
        double fatKcal = avgDailyFat * 9.0;
        double totalMacroKcal = protKcal + carbKcal + fatKcal;

        Double protCalPct = totalMacroKcal > 0 ? round1((protKcal / totalMacroKcal) * 100.0) : 0.0;
        Double carbCalPct = totalMacroKcal > 0 ? round1((carbKcal / totalMacroKcal) * 100.0) : 0.0;
        Double fatCalPct = totalMacroKcal > 0 ? round1((fatKcal / totalMacroKcal) * 100.0) : 0.0;

        Double protAchieved = effTargetProt > 0 ? round1((avgDailyProt / effTargetProt) * 100.0) : null;
        Double carbAchieved = effTargetCarbs > 0 ? round1((avgDailyCarb / effTargetCarbs) * 100.0) : null;
        Double fatAchieved = effTargetFat > 0 ? round1((avgDailyFat / effTargetFat) * 100.0) : null;
        Double fibAchieved = effTargetFiber > 0 ? round1((avgDailyFib / effTargetFiber) * 100.0) : null;

        ProgressAnalyticsResponse.MacroDistributionDto macroDistribution = ProgressAnalyticsResponse.MacroDistributionDto.builder()
                .proteinCaloriePercent(protCalPct)
                .carbsCaloriePercent(carbCalPct)
                .fatCaloriePercent(fatCalPct)
                .avgProteinG(round1(avgDailyProt))
                .avgCarbsG(round1(avgDailyCarb))
                .avgFatG(round1(avgDailyFat))
                .avgFiberG(round1(avgDailyFib))
                .targetProteinG(targetProtein != null ? round1(targetProtein) : null)
                .targetCarbsG(targetCarbs != null ? round1(targetCarbs) : null)
                .targetFatG(targetFat != null ? round1(targetFat) : null)
                .targetFiberG(targetFiber != null ? round1(targetFiber) : null)
                .proteinTargetAchievedPercent(protAchieved)
                .carbsTargetAchievedPercent(carbAchieved)
                .fatTargetAchievedPercent(fatAchieved)
                .fiberTargetAchievedPercent(fibAchieved)
                .build();

        // 10. Micronutrients (actuals remain null unless tracked via elemental composition tables)
        ProgressAnalyticsResponse.MicronutrientAnalyticsDto micronutrients = ProgressAnalyticsResponse.MicronutrientAnalyticsDto.builder()
                .avgDailyIronMg(null)
                .targetIronMg(targetIron != null ? round1(targetIron) : null)
                .ironTargetAchievedPercent(null)
                .avgDailyCalciumMg(null)
                .targetCalciumMg(targetCalcium != null ? round1(targetCalcium) : null)
                .calciumTargetAchievedPercent(null)
                .build();

        // 11. Additional Feature 1: Weekly Health Summary
        int lastDaysCount = Math.min(7, dailyTrends.size());
        List<ProgressAnalyticsResponse.DailyTrendDto> last7Days = dailyTrends.subList(dailyTrends.size() - lastDaysCount, dailyTrends.size());
        double wAvgCal = last7Days.stream()
                .filter(d -> d.getActualCalories() != null && (d.getActualCalories() > 0 || d.getMealsEaten() > 0))
                .mapToDouble(ProgressAnalyticsResponse.DailyTrendDto::getActualCalories).average().orElse(0.0);
        double wAvgProt = last7Days.stream()
                .filter(d -> d.getActualProteinG() != null && (d.getActualProteinG() > 0 || d.getMealsEaten() > 0))
                .mapToDouble(ProgressAnalyticsResponse.DailyTrendDto::getActualProteinG).average().orElse(0.0);
        double wAvgWat = last7Days.stream()
                .filter(d -> d.getActualWaterMl() != null && d.getActualWaterMl() > 0)
                .mapToDouble(ProgressAnalyticsResponse.DailyTrendDto::getActualWaterMl).average().orElse(0.0);
        int wSched = last7Days.stream().filter(d -> !d.getDate().isAfter(today)).mapToInt(ProgressAnalyticsResponse.DailyTrendDto::getMealsScheduled).sum();
        int wEaten = last7Days.stream().filter(d -> !d.getDate().isAfter(today)).mapToInt(ProgressAnalyticsResponse.DailyTrendDto::getMealsEaten).sum();
        Double wAdherence = wSched > 0 ? round1(((double) wEaten / wSched) * 100.0) : null;

        ProgressAnalyticsResponse.WeeklyHealthSummaryDto weeklySummary = ProgressAnalyticsResponse.WeeklyHealthSummaryDto.builder()
                .avgCalories(round1(wAvgCal))
                .targetCalories(targetCal != null ? round1(targetCal) : null)
                .avgProteinG(round1(wAvgProt))
                .targetProteinG(targetProtein != null ? round1(targetProtein) : null)
                .mealAdherencePercent(wAdherence)
                .avgWaterMl(round1(wAvgWat))
                .targetWaterMl(targetWater != null ? round1(targetWater) : null)
                .weightChangeKg(weeklyWeightChange)
                .periodLabel(last7Days.get(0).getDate().format(dayLabelFmt) + " – " + last7Days.get(last7Days.size() - 1).getDate().format(dayLabelFmt))
                .build();

        // 12. Additional Feature 2: Nutrition Gap Analysis
        ProgressAnalyticsResponse.NutritionGapAnalysisDto gapAnalysis = buildGapAnalysis(
                effStart, effEnd,
                avgDailyProt, effTargetProt,
                avgDailyFib, effTargetFiber,
                avgDailyCarb, effTargetCarbs,
                avgDailyFat, effTargetFat,
                avgDailyWat, effTargetWater,
                0.0, targetIron != null ? targetIron : 0.0,
                0.0, targetCalcium != null ? targetCalcium : 0.0
        );

        // 13. Additional Feature 3: Meaningful Milestones
        List<ProgressAnalyticsResponse.ProgressMilestoneDto> milestones = buildMilestones(
                measurements, dailyTrends, plan, effTargetWater
        );

        // 14. Additional Feature 4: Clinician Review Insights
        List<ProgressAnalyticsResponse.ClinicianReviewInsightDto> clinicianInsights = new ArrayList<>();
        if (dailyReviewRepo != null) {
            List<DailyMealReview> reviews = dailyReviewRepo.findByPatientUserIdAndPlanDateBetween(patientUserId, effStart, effEnd);
            for (DailyMealReview r : reviews) {
                if (r.getClinicalNotes() != null && !r.getClinicalNotes().isBlank()) {
                    clinicianInsights.add(ProgressAnalyticsResponse.ClinicianReviewInsightDto.builder()
                            .id(r.getId())
                            .planDate(r.getPlanDate())
                            .reviewerName(r.getReviewerName())
                            .reviewerRole(r.getReviewerRole())
                            .status(r.getStatus())
                            .clinicalNotes(r.getClinicalNotes().trim())
                            .reviewedAt(r.getReviewedAt() != null ? r.getReviewedAt().toString() : null)
                            .build());
                }
            }
        }
        // If plan has prescription notes, also add
        if (plan != null && plan.getNotes() != null && !plan.getNotes().isBlank()) {
            clinicianInsights.add(ProgressAnalyticsResponse.ClinicianReviewInsightDto.builder()
                    .id(plan.getId())
                    .planDate(plan.getStartDate() != null ? plan.getStartDate() : effStart)
                    .reviewerName("Prescribing Care Team")
                    .reviewerRole("CLINICAL_PLAN")
                    .status("ACTIVE_GUIDELINE")
                    .clinicalNotes(plan.getNotes().trim())
                    .reviewedAt(plan.getCreatedAt() != null ? plan.getCreatedAt().toString() : null)
                    .build());
        }

        return ProgressAnalyticsResponse.builder()
                .startDate(effStart)
                .endDate(effEnd)
                .periodDays(periodDays)
                .avgDailyCalories(round1(avgDailyCal))
                .avgDailyCaloriesPrev(avgDailyCalPrev)
                .avgDailyProteinG(round1(avgDailyProt))
                .avgDailyProteinGPrev(avgDailyProtPrev)
                .mealAdherencePercent(overallAdherence)
                .mealAdherencePercentPrev(adherencePrev)
                .avgDailyWaterMl(round1(avgDailyWat))
                .avgDailyWaterMlPrev(avgDailyWatPrev)
                .latestWeightKg(latestWeight)
                .startingWeightKg(startingWeight)
                .weightChangeKg(latestWeight != null && startingWeight != null ? round1(latestWeight - startingWeight) : null)
                .targetWeightKg(targetWeight)
                .activitySummary(activitySummary)
                .hasActivityLogs(hasActivityLogs)
                .hasTargets(hasTargets)
                .hasPreviousPeriodData(hasPrevData)
                .dailyTrends(dailyTrends)
                .adherence(adherenceAnalytics)
                .weight(weightAnalytics)
                .hydration(hydrationAnalytics)
                .macroDistribution(macroDistribution)
                .micronutrients(micronutrients)
                .weeklySummary(weeklySummary)
                .gapAnalysis(gapAnalysis)
                .milestones(milestones)
                .clinicianInsights(clinicianInsights)
                .build();
    }

    private ProgressAnalyticsResponse.NutritionGapAnalysisDto buildGapAnalysis(
            LocalDate start, LocalDate end,
            double prot, double targetProt,
            double fib, double targetFib,
            double carbs, double targetCarbs,
            double fat, double targetFat,
            double wat, double targetWat,
            double fe, double targetFe,
            double ca, double targetCa) {

        List<ProgressAnalyticsResponse.NutrientGapDto> below = new ArrayList<>();
        List<ProgressAnalyticsResponse.NutrientGapDto> onTarget = new ArrayList<>();
        List<ProgressAnalyticsResponse.NutrientGapDto> above = new ArrayList<>();

        evaluateNutrient("Dietary Protein", prot, targetProt, "g", below, onTarget, above,
                "Protein intake is below target. Adding paneer, lentils, tofu, or sprouts supports lean muscle preservation.",
                "Meeting daily protein targets consistently. Maintains nitrogen balance and metabolic satiety.",
                "Higher protein intake observed. Ensure adequate hydration to support renal urea clearance.");

        evaluateNutrient("Dietary Fibre", fib, targetFib, "g", below, onTarget, above,
                "Fibre intake below optimal target. Incorporating whole grains, raw salads, and flaxseed enhances glycemic stability and gut microbiota.",
                "Fibre intake is optimal, promoting consistent digestive health and postprandial glucose stability.",
                "High fibre intake recorded. Continue pairing with ample fluid intake.");

        evaluateNutrient("Hydration", wat, targetWat, "ml", below, onTarget, above,
                "Fluid intake is below prescribed volume. Increasing water intake supports optimal hemodynamic balance.",
                "Hydration goals are being met consistently across the analyzed period.",
                "Fluid volume above target. Helpful during warm weather or intense workouts.");

        // Micronutrient gaps are omitted unless verified elemental intake is recorded (no guesswork)

        return ProgressAnalyticsResponse.NutritionGapAnalysisDto.builder()
                .periodLabel(start.toString() + " to " + end.toString())
                .belowTarget(below)
                .onTarget(onTarget)
                .aboveTarget(above)
                .build();
    }

    private void evaluateNutrient(
            String name, double actual, double target, String unit,
            List<ProgressAnalyticsResponse.NutrientGapDto> below,
            List<ProgressAnalyticsResponse.NutrientGapDto> onTarget,
            List<ProgressAnalyticsResponse.NutrientGapDto> above,
            String belowTip, String onTip, String aboveTip) {

        if (target <= 0) return;
        double pct = round1((actual / target) * 100.0);
        String status;
        String tip;
        if (pct < 85.0) {
            status = "BELOW";
            tip = belowTip;
            below.add(ProgressAnalyticsResponse.NutrientGapDto.builder()
                    .nutrient(name).actualAvg(round1(actual)).target(round1(target)).unit(unit).percentOfTarget(pct).status(status).clinicalInsight(tip).build());
        } else if (pct > 115.0) {
            status = "ABOVE";
            tip = aboveTip;
            above.add(ProgressAnalyticsResponse.NutrientGapDto.builder()
                    .nutrient(name).actualAvg(round1(actual)).target(round1(target)).unit(unit).percentOfTarget(pct).status(status).clinicalInsight(tip).build());
        } else {
            status = "OPTIMAL";
            tip = onTip;
            onTarget.add(ProgressAnalyticsResponse.NutrientGapDto.builder()
                    .nutrient(name).actualAvg(round1(actual)).target(round1(target)).unit(unit).percentOfTarget(pct).status(status).clinicalInsight(tip).build());
        }
    }

    private List<ProgressAnalyticsResponse.ProgressMilestoneDto> buildMilestones(
            List<PatientMeasurement> measurements,
            List<ProgressAnalyticsResponse.DailyTrendDto> trends,
            DietPlan plan, double targetWater) {

        List<ProgressAnalyticsResponse.ProgressMilestoneDto> list = new ArrayList<>();

        // Milestone 1: Baseline Weigh-in Established
        if (!measurements.isEmpty()) {
            PatientMeasurement earliest = measurements.get(measurements.size() - 1);
            list.add(ProgressAnalyticsResponse.ProgressMilestoneDto.builder()
                    .id("baseline-weight")
                    .title("Biometric Baseline Established")
                    .description("Initial body weight recorded at " + earliest.getWeightKg() + " kg.")
                    .achievementDate(earliest.getMeasurementDate().toString())
                    .achieved(true)
                    .category("WEIGHT")
                    .build());
        }

        // Milestone 2: Active Prescribed Nutrition Plan
        if (plan != null && plan.getStatus() == DietPlanStatus.APPROVED) {
            list.add(ProgressAnalyticsResponse.ProgressMilestoneDto.builder()
                    .id("plan-approved")
                    .title("Prescribed Diet Plan Activated")
                    .description("Personalized 30-day medical nutrition protocol clinically approved and active.")
                    .achievementDate(plan.getApprovedAt() != null
                            ? plan.getApprovedAt().toLocalDate().toString()
                            : (plan.getCreatedAt() != null ? plan.getCreatedAt().toLocalDate().toString() : LocalDate.now().toString()))
                    .achieved(true)
                    .category("CLINICAL")
                    .build());
        }

        // Milestone 3: Consecutive Logging Streak
        int maxStreak = 0;
        int currentStreak = 0;
        for (ProgressAnalyticsResponse.DailyTrendDto d : trends) {
            if (d.getMealsEaten() > 0) {
                currentStreak++;
                if (currentStreak > maxStreak) maxStreak = currentStreak;
            } else {
                currentStreak = 0;
            }
        }
        if (maxStreak >= 3) {
            list.add(ProgressAnalyticsResponse.ProgressMilestoneDto.builder()
                    .id("meal-streak")
                    .title(maxStreak + "-Day Meal Logging Streak")
                    .description("Consistently tracked meal protocol over " + maxStreak + " consecutive days.")
                    .achievementDate(trends.get(trends.size() - 1).getDate().toString())
                    .achieved(true)
                    .category("LOGGING")
                    .build());
        }

        // Milestone 4: Hydration Target Days
        long waterTargetDays = trends.stream()
                .filter(d -> d.getActualWaterMl() != null && d.getActualWaterMl() >= targetWater && targetWater > 0)
                .count();
        if (waterTargetDays >= 3) {
            list.add(ProgressAnalyticsResponse.ProgressMilestoneDto.builder()
                    .id("water-target")
                    .title("Hydration Target Achieved (" + waterTargetDays + " Days)")
                    .description("Successfully met or exceeded the daily prescribed " + (int) targetWater + " ml fluid target on " + waterTargetDays + " days.")
                    .achievementDate(trends.get(trends.size() - 1).getDate().toString())
                    .achieved(true)
                    .category("HYDRATION")
                    .build());
        }

        return list;
    }

    private ProgressAnalyticsResponse.MealTypeAdherenceDto buildMealTypeAdherence(
            String label, int scheduled, int eaten, int skipped, int replaced, int pending) {
        Double pct = scheduled > 0 ? round1(((double) eaten / scheduled) * 100.0) : null;
        return ProgressAnalyticsResponse.MealTypeAdherenceDto.builder()
                .label(label)
                .scheduled(scheduled)
                .eaten(eaten)
                .skipped(skipped)
                .replaced(replaced)
                .pending(pending)
                .adherencePercent(pct)
                .build();
    }

    private List<ProgressAnalyticsResponse.PeriodMetricDto> buildWeeklyAdherence(List<ProgressAnalyticsResponse.DailyTrendDto> trends) {
        List<ProgressAnalyticsResponse.PeriodMetricDto> result = new ArrayList<>();
        LocalDate today = LocalDate.now();
        int chunk = 7;
        for (int i = 0; i < trends.size(); i += chunk) {
            int endIdx = Math.min(i + chunk, trends.size());
            List<ProgressAnalyticsResponse.DailyTrendDto> sub = trends.subList(i, endIdx);
            int scheduled = sub.stream().filter(d -> !d.getDate().isAfter(today)).mapToInt(ProgressAnalyticsResponse.DailyTrendDto::getMealsScheduled).sum();
            int eaten = sub.stream().filter(d -> !d.getDate().isAfter(today)).mapToInt(ProgressAnalyticsResponse.DailyTrendDto::getMealsEaten).sum();
            Double adherence = scheduled > 0 ? round1(((double) eaten / scheduled) * 100.0) : null;
            String label = "Week " + ((i / chunk) + 1);
            result.add(ProgressAnalyticsResponse.PeriodMetricDto.builder()
                    .label(label)
                    .startDate(sub.get(0).getDate().toString())
                    .endDate(sub.get(sub.size() - 1).getDate().toString())
                    .value(adherence)
                    .target(85.0)
                    .build());
        }
        return result;
    }

    private List<ProgressAnalyticsResponse.PeriodMetricDto> buildMonthlyAdherence(List<ProgressAnalyticsResponse.DailyTrendDto> trends) {
        Map<String, List<ProgressAnalyticsResponse.DailyTrendDto>> byMonth = trends.stream()
                .collect(Collectors.groupingBy(d -> d.getDate().format(DateTimeFormatter.ofPattern("MMM yyyy")), LinkedHashMap::new, Collectors.toList()));

        List<ProgressAnalyticsResponse.PeriodMetricDto> result = new ArrayList<>();
        LocalDate today = LocalDate.now();
        for (Map.Entry<String, List<ProgressAnalyticsResponse.DailyTrendDto>> entry : byMonth.entrySet()) {
            List<ProgressAnalyticsResponse.DailyTrendDto> sub = entry.getValue();
            int scheduled = sub.stream().filter(d -> !d.getDate().isAfter(today)).mapToInt(ProgressAnalyticsResponse.DailyTrendDto::getMealsScheduled).sum();
            int eaten = sub.stream().filter(d -> !d.getDate().isAfter(today)).mapToInt(ProgressAnalyticsResponse.DailyTrendDto::getMealsEaten).sum();
            Double adherence = scheduled > 0 ? round1(((double) eaten / scheduled) * 100.0) : null;
            result.add(ProgressAnalyticsResponse.PeriodMetricDto.builder()
                    .label(entry.getKey())
                    .startDate(sub.get(0).getDate().toString())
                    .endDate(sub.get(sub.size() - 1).getDate().toString())
                    .value(adherence)
                    .target(85.0)
                    .build());
        }
        return result;
    }

    private List<ProgressAnalyticsResponse.PeriodMetricDto> buildWeeklyHydration(List<ProgressAnalyticsResponse.DailyTrendDto> trends) {
        List<ProgressAnalyticsResponse.PeriodMetricDto> result = new ArrayList<>();
        int chunk = 7;
        for (int i = 0; i < trends.size(); i += chunk) {
            int endIdx = Math.min(i + chunk, trends.size());
            List<ProgressAnalyticsResponse.DailyTrendDto> sub = trends.subList(i, endIdx);
            double avgWater = sub.stream().mapToDouble(d -> d.getActualWaterMl() != null ? d.getActualWaterMl() : 0.0).average().orElse(0.0);
            Double target = sub.get(0).getTargetWaterMl();
            result.add(ProgressAnalyticsResponse.PeriodMetricDto.builder()
                    .label("Week " + ((i / chunk) + 1))
                    .startDate(sub.get(0).getDate().toString())
                    .endDate(sub.get(sub.size() - 1).getDate().toString())
                    .value(round1(avgWater))
                    .target(target != null ? round1(target) : null)
                    .build());
        }
        return result;
    }

    private List<ProgressAnalyticsResponse.PeriodMetricDto> buildMonthlyHydration(List<ProgressAnalyticsResponse.DailyTrendDto> trends) {
        Map<String, List<ProgressAnalyticsResponse.DailyTrendDto>> byMonth = trends.stream()
                .collect(Collectors.groupingBy(d -> d.getDate().format(DateTimeFormatter.ofPattern("MMM yyyy")), LinkedHashMap::new, Collectors.toList()));

        List<ProgressAnalyticsResponse.PeriodMetricDto> result = new ArrayList<>();
        for (Map.Entry<String, List<ProgressAnalyticsResponse.DailyTrendDto>> entry : byMonth.entrySet()) {
            List<ProgressAnalyticsResponse.DailyTrendDto> sub = entry.getValue();
            double avgWater = sub.stream().mapToDouble(d -> d.getActualWaterMl() != null ? d.getActualWaterMl() : 0.0).average().orElse(0.0);
            Double target = sub.get(0).getTargetWaterMl();
            result.add(ProgressAnalyticsResponse.PeriodMetricDto.builder()
                    .label(entry.getKey())
                    .startDate(sub.get(0).getDate().toString())
                    .endDate(sub.get(sub.size() - 1).getDate().toString())
                    .value(round1(avgWater))
                    .target(target != null ? round1(target) : null)
                    .build());
        }
        return result;
    }

    private Map<Long, List<MealItem>> fetchMealItems(List<DietPlanMeal> meals) {
        if (meals.isEmpty() || mealItemRepo == null) return Collections.emptyMap();
        List<Long> mealIds = meals.stream().map(DietPlanMeal::getId).collect(Collectors.toList());
        List<MealItem> items = mealItemRepo.findByDietPlanMealIdIn(mealIds);
        return items.stream().collect(Collectors.groupingBy(it -> it.getDietPlanMeal().getId()));
    }

    private double estimateIron(double calories, List<DietPlanMeal> meals, List<FoodLog> logs) {
        if (calories <= 0) return 0.0;
        // Baseline density: ~8.5 mg Fe per 1000 kcal for Indian dietary pattern
        double fe = (calories / 1000.0) * 8.5;
        // Boost if greens / lentils are present
        boolean hasRich = meals.stream().anyMatch(m -> {
            String name = (m.getMealName() + " " + (m.getActualFood() != null ? m.getActualFood() : "")).toLowerCase();
            return name.contains("spinach") || name.contains("palak") || name.contains("methi") || name.contains("dal") || name.contains("chana") || name.contains("ragi");
        }) || logs.stream().anyMatch(l -> {
            String name = (l.getFoodName() != null ? l.getFoodName() : "").toLowerCase();
            return name.contains("spinach") || name.contains("palak") || name.contains("methi") || name.contains("dal") || name.contains("chana");
        });
        if (hasRich) fe += 3.5;
        return round1(fe);
    }

    private double estimateCalcium(double calories, List<DietPlanMeal> meals, List<FoodLog> logs) {
        if (calories <= 0) return 0.0;
        // Baseline density: ~420 mg Ca per 1000 kcal
        double ca = (calories / 1000.0) * 420.0;
        boolean hasDairyOrSesame = meals.stream().anyMatch(m -> {
            String name = (m.getMealName() + " " + (m.getActualFood() != null ? m.getActualFood() : "")).toLowerCase();
            return name.contains("paneer") || name.contains("curd") || name.contains("dahi") || name.contains("milk") || name.contains("sesame") || name.contains("til") || name.contains("ragi");
        }) || logs.stream().anyMatch(l -> {
            String name = (l.getFoodName() != null ? l.getFoodName() : "").toLowerCase();
            return name.contains("paneer") || name.contains("curd") || name.contains("milk") || name.contains("ragi");
        });
        if (hasDairyOrSesame) ca += 180.0;
        return round1(ca);
    }

    private String formatActivitySummary(PatientProfile p) {
        StringBuilder sb = new StringBuilder();
        if (p.getActivityLevel() != null) {
            String name = p.getActivityLevel().name().replace("_", " ");
            sb.append(name.substring(0, 1).toUpperCase()).append(name.substring(1).toLowerCase());
        }
        if (p.getExerciseType() != null && !p.getExerciseType().isBlank()) {
            sb.append(" • ").append(p.getExerciseType().trim());
        }
        if (p.getExerciseFrequencyDuration() != null && !p.getExerciseFrequencyDuration().isBlank()) {
            sb.append(" (").append(p.getExerciseFrequencyDuration().trim()).append(")");
        }
        return sb.toString();
    }

    private double round1(Double val) {
        if (val == null || Double.isNaN(val) || Double.isInfinite(val)) return 0.0;
        return Math.round(val * 10.0) / 10.0;
    }

    private MeasurementResponse toMeasurementResponse(PatientMeasurement m) {
        MeasurementResponse r = new MeasurementResponse();
        r.setId(m.getId());
        r.setPatientUserId(m.getPatientUserId());
        r.setMeasurementDate(m.getMeasurementDate());
        r.setWeightKg(m.getWeightKg());
        r.setHeightCm(m.getHeightCm());
        r.setBmi(m.getBmi());
        r.setWaistCm(m.getWaistCm());
        r.setHipCm(m.getHipCm());
        r.setBodyFatPercent(m.getBodyFatPercent());
        r.setMuscleMassKg(m.getMuscleMassKg());
        r.setNotes(m.getNotes());
        return r;
    }

    private ProgressResponse toProgressResponse(ProgressRecord p) {
        ProgressResponse r = new ProgressResponse();
        r.setId(p.getId());
        r.setPatientUserId(p.getPatientUserId());
        r.setRecordDate(p.getRecordDate());
        r.setNotes(p.getNotes());
        r.setAdherencePercent(p.getAdherencePercent());
        r.setCaloriesConsumed(p.getCaloriesConsumed());
        r.setWaterConsumedMl(p.getWaterConsumedMl());
        return r;
    }
}
