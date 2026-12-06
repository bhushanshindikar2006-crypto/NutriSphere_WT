package com.nutrisphere.nutrition.logging;

import com.nutrisphere.assignment.DietitianPatientRepository;
import com.nutrisphere.assignment.DoctorPatientRepository;
import com.nutrisphere.exception.ResourceNotFoundException;
import com.nutrisphere.nutrition.dietplan.*;
import com.nutrisphere.nutrition.food.FoodCompositionService;
import com.nutrisphere.nutrition.hydration.WaterLogRepository;
import com.nutrisphere.nutrition.logging.dto.*;
import com.nutrisphere.patient.PatientProfile;
import com.nutrisphere.patient.PatientRepository;
import com.nutrisphere.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class FoodLogService {
    private final FoodLogRepository logRepo;
    private final MealDeviationRepository deviationRepo;
    private final DietPlanRepository planRepo;
    private final DietPlanMealRepository mealRepo;
    private final WaterLogRepository waterLogRepo;
    private final UserRepository userRepo;
    private final PatientRepository patientRepo;
    private final DoctorPatientRepository doctorPatientRepo;
    private final DietitianPatientRepository dietitianPatientRepo;

    @Autowired(required = false)
    private MealItemRepository mealItemRepo;

    @Autowired(required = false)
    private FoodCompositionService foodCompositionService;

    @Transactional
    public FoodLogResponse logFood(Long patientUserId, FoodLogRequest req) {
        assertMealBelongsToPatient(req.getDietPlanMealId(), patientUserId);

        Double calories = req.getCalories();
        Double proteinG = req.getProteinG();
        Double carbsG = req.getCarbsG();
        Double fatG = req.getFatG();
        Double fiberG = req.getFiberG();
        Long foodItemId = req.getFoodItemId();

        // Calculate nutritional values dynamically from ICMR-NIN food composition database
        String resolvedNotes = req.getNotes();
        if ((calories == null || calories == 0.0) && req.getFoodName() != null && foodCompositionService != null) {
            double qty = (req.getQuantityG() != null && req.getQuantityG() > 0) ? req.getQuantityG() : 100.0;
            var resolved = foodCompositionService.resolveNutrients(req.getFoodName(), qty);
            if (!resolved.isUnmatched()) {
                calories = resolved.getCalories();
                proteinG = resolved.getProteinG();
                carbsG = resolved.getCarbsG();
                fatG = resolved.getFatG();
                fiberG = resolved.getFiberG();
                if (foodItemId == null) {
                    foodItemId = resolved.getFoodItemId();
                }
            } else if (resolvedNotes == null || resolvedNotes.isBlank()) {
                resolvedNotes = "Unmatched in food composition database; enter verified nutrition if known.";
            }
        }

        FoodLog log = FoodLog.builder()
            .patientUserId(patientUserId).foodItemId(foodItemId)
            .foodName(req.getFoodName()).logDate(req.getLogDate())
            .logTime(req.getLogTime() != null ? req.getLogTime() : LocalTime.now())
            .mealType(req.getMealType() != null ? req.getMealType() : "SNACK")
            .quantityG(req.getQuantityG() != null ? req.getQuantityG() : 100.0)
            .calories(calories != null ? calories : 0.0)
            .proteinG(proteinG != null ? proteinG : 0.0)
            .carbsG(carbsG != null ? carbsG : 0.0)
            .fatG(fatG != null ? fatG : 0.0)
            .fiberG(fiberG != null ? fiberG : 0.0)
            .notes(resolvedNotes).dietPlanMealId(req.getDietPlanMealId())
            .difficultyReason(req.getDifficultyReason())
            .difficultyRating(req.getDifficultyRating())
            .symptomsReported(req.getSymptomsReported())
            .build();
        return toResponse(logRepo.save(log));
    }

    public List<FoodLogResponse> getLogsForDate(Long patientUserId, LocalDate date) {
        return logRepo.findByPatientUserIdAndLogDateOrderByLogTime(patientUserId, date)
            .stream().map(this::toResponse).collect(Collectors.toList());
    }

    public List<FoodLogResponse> getLogsForRange(Long patientUserId, LocalDate from, LocalDate to) {
        return logRepo.findByPatientUserIdAndLogDateBetweenOrderByLogDateAscLogTimeAsc(patientUserId, from, to)
            .stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Transactional
    public void recordDeviation(Long patientUserId, MealDeviationRequest req) {
        assertMealBelongsToPatient(req.getDietPlanMealId(), patientUserId);
        MealDeviation d = MealDeviation.builder()
            .patientUserId(patientUserId).dietPlanMealId(req.getDietPlanMealId())
            .deviationDate(req.getDeviationDate()).reason(req.getReason())
            .actualFood(req.getActualFood()).notes(req.getNotes()).build();
        deviationRepo.save(d);
    }

    public PlannedVsActualResponse getPlannedVsActual(Long patientUserId, LocalDate date) {
        PlannedVsActualResponse r = new PlannedVsActualResponse();
        r.setDate(date);
        var logs = logRepo.findByPatientUserIdAndLogDateOrderByLogTime(patientUserId, date);
        var approvedPlan = planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.APPROVED)
            .or(() -> planRepo.findByPatientUserIdAndStatus(patientUserId, DietPlanStatus.APPROVED))
            .orElse(null);

        double[] intake = computeUnifiedIntake(patientUserId, date, logs, approvedPlan);
        r.setActualCalories(intake[0]);
        r.setActualProteinG(intake[1]);
        r.setActualCarbsG(intake[2]);
        r.setActualFatG(intake[3]);

        if (approvedPlan != null) {
            r.setPlannedCalories(approvedPlan.getTargetCalories() != null ? approvedPlan.getTargetCalories() : 0);
            r.setPlannedProteinG(approvedPlan.getTargetProteinG() != null ? approvedPlan.getTargetProteinG() : 0);
            r.setPlannedCarbsG(approvedPlan.getTargetCarbsG() != null ? approvedPlan.getTargetCarbsG() : 0);
            r.setPlannedFatG(approvedPlan.getTargetFatG() != null ? approvedPlan.getTargetFatG() : 0);
        }
        if (r.getPlannedCalories() != null && r.getPlannedCalories() > 0) {
            r.setAdherencePercent(Math.min(100, (r.getActualCalories() / r.getPlannedCalories()) * 100));
        }
        return r;
    }

    @Transactional
    public FoodLogResponse updateFoodLog(Long id, Long patientUserId, FoodLogRequest req) {
        FoodLog log = logRepo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("FoodLog", id));
        if (!log.getPatientUserId().equals(patientUserId)) {
            throw new com.nutrisphere.exception.ForbiddenException("Cannot edit another patient's food log");
        }
        if (req.getFoodName() != null && !req.getFoodName().isBlank()) log.setFoodName(req.getFoodName());
        if (req.getMealType() != null) log.setMealType(req.getMealType());
        if (req.getQuantityG() != null) log.setQuantityG(req.getQuantityG());
        if (req.getNotes() != null) log.setNotes(req.getNotes());
        if (req.getLogDate() != null) log.setLogDate(req.getLogDate());
        if (req.getLogTime() != null) log.setLogTime(req.getLogTime());
        if (req.getDifficultyReason() != null) log.setDifficultyReason(req.getDifficultyReason());
        if (req.getDifficultyRating() != null) log.setDifficultyRating(req.getDifficultyRating());
        if (req.getSymptomsReported() != null) log.setSymptomsReported(req.getSymptomsReported());

        if (req.getCalories() != null && req.getCalories() > 0) {
            log.setCalories(req.getCalories());
            log.setProteinG(req.getProteinG());
            log.setCarbsG(req.getCarbsG());
            log.setFatG(req.getFatG());
            log.setFiberG(req.getFiberG());
        } else if (foodCompositionService != null && log.getFoodName() != null) {
            double qty = log.getQuantityG() != null && log.getQuantityG() > 0 ? log.getQuantityG() : 100.0;
            var resolved = foodCompositionService.resolveNutrients(log.getFoodName(), qty);
            if (!resolved.isUnmatched()) {
                log.setCalories(resolved.getCalories() != null ? resolved.getCalories() : 0.0);
                log.setProteinG(resolved.getProteinG() != null ? resolved.getProteinG() : 0.0);
                log.setCarbsG(resolved.getCarbsG() != null ? resolved.getCarbsG() : 0.0);
                log.setFatG(resolved.getFatG() != null ? resolved.getFatG() : 0.0);
                log.setFiberG(resolved.getFiberG() != null ? resolved.getFiberG() : 0.0);
                if (log.getFoodItemId() == null) log.setFoodItemId(resolved.getFoodItemId());
            }
        }

        return toResponse(logRepo.save(log));
    }

    @Transactional
    public void deleteFoodLog(Long id, Long patientUserId) {
        FoodLog log = logRepo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("FoodLog", id));
        if (!log.getPatientUserId().equals(patientUserId)) {
            throw new com.nutrisphere.exception.ForbiddenException("Cannot delete another patient's food log");
        }
        logRepo.delete(log);
    }

    /**
     * Requirement 10: Ingredient-Based Meal Builder direct logging
     */
    @Transactional
    public List<FoodLogResponse> logCustomMeal(Long patientUserId, MealBuilderRequest req) {
        LocalDate date = req.getLogDate() != null ? req.getLogDate() : LocalDate.now();
        String mealType = req.getMealType() != null ? req.getMealType().toUpperCase() : "LUNCH";
        List<FoodLog> logsToSave = new ArrayList<>();

        if (req.getIngredients() == null || req.getIngredients().isEmpty()) {
            throw new IllegalArgumentException("At least one ingredient is required to build a meal");
        }

        double totalCalories = 0.0;
        double totalProtein = 0.0;
        double totalCarbs = 0.0;
        double totalFat = 0.0;
        double totalFiber = 0.0;
        StringBuilder recipeIngredients = new StringBuilder();

        for (MealBuilderRequest.IngredientItem item : req.getIngredients()) {
            double c = item.getCalories() != null ? item.getCalories() : 0.0;
            double p = item.getProteinG() != null ? item.getProteinG() : 0.0;
            double cb = item.getCarbsG() != null ? item.getCarbsG() : 0.0;
            double f = item.getFatG() != null ? item.getFatG() : 0.0;
            double fb = item.getFiberG() != null ? item.getFiberG() : 0.0;

            totalCalories += c;
            totalProtein += p;
            totalCarbs += cb;
            totalFat += f;
            totalFiber += fb;

            if (recipeIngredients.length() > 0) recipeIngredients.append(", ");
            recipeIngredients.append(item.getFoodName()).append(" (").append(item.getQuantity()).append(" ").append(item.getUnit() != null ? item.getUnit() : "g").append(")");
        }

        String notes = "Custom Recipe [" + req.getMealName() + "]: " + recipeIngredients;
        if (req.getNotes() != null && !req.getNotes().isBlank()) {
            notes += " | Note: " + req.getNotes();
        }

        // Consolidated entry for the built meal
        FoodLog consolidatedLog = FoodLog.builder()
            .patientUserId(patientUserId)
            .foodName(req.getMealName())
            .mealType(mealType)
            .logDate(date)
            .logTime(LocalTime.now())
            .calories(Math.round(totalCalories * 10.0) / 10.0)
            .proteinG(Math.round(totalProtein * 10.0) / 10.0)
            .carbsG(Math.round(totalCarbs * 10.0) / 10.0)
            .fatG(Math.round(totalFat * 10.0) / 10.0)
            .fiberG(Math.round(totalFiber * 10.0) / 10.0)
            .quantityG(100.0)
            .notes(notes)
            .build();

        return List.of(toResponse(logRepo.save(consolidatedLog)));
    }

    /**
     * Requirement 7: Automated Daily Nutrition Report for Patient and Assigned Doctor/Dietitian
     */
    public DailyNutritionReportResponse buildDailyReport(Long patientUserId, LocalDate date) {
        String patientName = userRepo.findById(patientUserId).map(u -> u.getFullName()).orElse("Patient");
        List<FoodLog> logs = logRepo.findByPatientUserIdAndLogDateOrderByLogTime(patientUserId, date);

        var approvedPlan = planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.APPROVED)
            .or(() -> planRepo.findByPatientUserIdAndStatus(patientUserId, DietPlanStatus.APPROVED));

        double[] unifiedIntake = computeUnifiedIntake(patientUserId, date, logs, approvedPlan.orElse(null));
        double actualCalories = unifiedIntake[0];
        double actualProtein = unifiedIntake[1];
        double actualCarbs = unifiedIntake[2];
        double actualFat = unifiedIntake[3];

        Double waterMl = waterLogRepo.sumAmountForDate(patientUserId, date);
        double actualWaterMl = waterMl != null ? waterMl : 0.0;

        // Target values derive from approved plan or recorded patient profile attributes without duplication
        double plannedCalories = 0.0;
        double plannedProtein = 0.0;
        double plannedCarbs = 0.0;
        double plannedFat = 0.0;
        double plannedWaterMl = 0.0;

        if (approvedPlan.isPresent()) {
            DietPlan p = approvedPlan.get();
            if (p.getTargetCalories() != null && p.getTargetCalories() > 0) plannedCalories = p.getTargetCalories();
            if (p.getTargetProteinG() != null && p.getTargetProteinG() > 0) plannedProtein = p.getTargetProteinG();
            if (p.getTargetCarbsG() != null && p.getTargetCarbsG() > 0) plannedCarbs = p.getTargetCarbsG();
            if (p.getTargetFatG() != null && p.getTargetFatG() > 0) plannedFat = p.getTargetFatG();
            if (p.getTargetWaterMl() != null && p.getTargetWaterMl() > 0) plannedWaterMl = p.getTargetWaterMl();
        } else {
            PatientProfile prof = patientRepo.findByUserId(patientUserId).orElse(null);
            if (prof != null) {
                if (prof.getTargetDailyCalories() != null && prof.getTargetDailyCalories() > 0) {
                    plannedCalories = prof.getTargetDailyCalories();
                } else if (prof.getWeightKg() != null && prof.getHeightCm() != null && prof.getDateOfBirth() != null && prof.getWeightKg() > 20 && prof.getHeightCm() > 50) {
                    double w = prof.getWeightKg();
                    double h = prof.getHeightCm();
                    int age = java.time.Period.between(prof.getDateOfBirth(), LocalDate.now()).getYears();
                    boolean isFemale = prof.getGender() != com.nutrisphere.common.enums.Gender.MALE;
                    double bmr = (10.0 * w) + (6.25 * h) - (5.0 * age) + (isFemale ? -161.0 : 5.0);
                    double mult = 1.375;
                    if (prof.getActivityLevel() != null) {
                        switch (prof.getActivityLevel()) {
                            case SEDENTARY -> mult = 1.2;
                            case LIGHTLY_ACTIVE -> mult = 1.375;
                            case MODERATELY_ACTIVE -> mult = 1.55;
                            case VERY_ACTIVE -> mult = 1.725;
                            case EXTRA_ACTIVE -> mult = 1.9;
                        }
                    }
                    double tdee = bmr * mult;
                    String hg = prof.getHealthGoals() != null ? prof.getHealthGoals().toLowerCase() : "";
                    if (hg.contains("loss") || hg.contains("pcos") || hg.contains("deficit")) plannedCalories = Math.max(1200.0, tdee - 400.0);
                    else if (hg.contains("gain") || hg.contains("muscle")) plannedCalories = tdee + 350.0;
                    else plannedCalories = tdee;
                    plannedCalories = Math.round(plannedCalories / 10.0) * 10.0;
                }

                if (prof.getWeightKg() != null && prof.getWeightKg() > 20) {
                    plannedProtein = Math.round(prof.getWeightKg() * 1.3);
                }
                if (plannedCalories > 0) {
                    plannedFat = Math.round((plannedCalories * 0.28) / 9.0);
                    plannedCarbs = Math.max(100.0, Math.round((plannedCalories - (plannedProtein * 4.0) - (plannedFat * 9.0)) / 4.0));
                }
                if (prof.getTargetDailyWaterMl() != null && prof.getTargetDailyWaterMl() > 0) {
                    plannedWaterMl = prof.getTargetDailyWaterMl();
                } else if (prof.getWeightKg() != null && prof.getWeightKg() > 20) {
                    plannedWaterMl = Math.round(prof.getWeightKg() * 35.0);
                }
            }
        }

        double calScore = plannedCalories > 0 ? Math.min(100.0, (actualCalories / plannedCalories) * 100.0) : 0;
        double waterScore = plannedWaterMl > 0 ? Math.min(100.0, (actualWaterMl / plannedWaterMl) * 100.0) : 0;
        int adherence = (int) Math.round((calScore + waterScore) / 2.0);

        String adherenceStatus = adherence >= 85 ? "OPTIMAL" : (adherence >= 65 ? "ON_TRACK" : "NEEDS_ADJUSTMENT");

        // Doctor and Dietitian Names
        String docName = doctorPatientRepo.findByPatientUserIdAndActiveTrue(patientUserId).stream().findFirst()
            .flatMap(a -> userRepo.findById(a.getDoctorUserId()))
            .map(u -> "Dr. " + u.getFullName()).orElse(null);

        String dietName = dietitianPatientRepo.findByPatientUserIdAndActiveTrue(patientUserId).stream().findFirst()
            .flatMap(a -> userRepo.findById(a.getDietitianUserId()))
            .map(u -> u.getFullName()).orElse(null);

        // Collect difficulty feedback & notes
        List<DailyNutritionReportResponse.PatientDifficultyItem> difficulties = new ArrayList<>();
        List<String> patientNotes = new ArrayList<>();

        for (FoodLog l : logs) {
            if (l.getDifficultyReason() != null && !l.getDifficultyReason().isBlank() && !l.getDifficultyReason().equalsIgnoreCase("None")) {
                difficulties.add(DailyNutritionReportResponse.PatientDifficultyItem.builder()
                    .mealType(l.getMealType())
                    .foodName(l.getFoodName())
                    .difficultyReason(l.getDifficultyReason())
                    .difficultyRating(l.getDifficultyRating() != null ? l.getDifficultyRating() : 3)
                    .symptomsReported(l.getSymptomsReported())
                    .notes(l.getNotes())
                    .build());
            }
            if (l.getNotes() != null && !l.getNotes().isBlank()) {
                patientNotes.add(l.getMealType() + ": " + l.getNotes());
            }
        }

        // Also check MealDeviation table for any additional deviations logged today
        deviationRepo.findByPatientUserIdAndDeviationDate(patientUserId, date).forEach(d -> {
            difficulties.add(DailyNutritionReportResponse.PatientDifficultyItem.builder()
                .mealType("Meal Deviation")
                .foodName(d.getActualFood() != null ? d.getActualFood() : "Off-plan food")
                .difficultyReason(d.getReason() != null ? d.getReason() : "Diet deviation")
                .difficultyRating(4)
                .notes(d.getNotes())
                .build());
        });

        return DailyNutritionReportResponse.builder()
            .patientUserId(patientUserId)
            .patientName(patientName)
            .reportDate(date)
            .assignedDoctorName(docName)
            .assignedDietitianName(dietName)
            .plannedCalories(Math.round(plannedCalories * 10.0) / 10.0)
            .actualCalories(Math.round(actualCalories * 10.0) / 10.0)
            .calorieGap(Math.round((actualCalories - plannedCalories) * 10.0) / 10.0)
            .plannedProteinG(Math.round(plannedProtein * 10.0) / 10.0)
            .actualProteinG(Math.round(actualProtein * 10.0) / 10.0)
            .proteinGap(Math.round((actualProtein - plannedProtein) * 10.0) / 10.0)
            .plannedCarbsG(Math.round(plannedCarbs * 10.0) / 10.0)
            .actualCarbsG(Math.round(actualCarbs * 10.0) / 10.0)
            .carbsGap(Math.round((actualCarbs - plannedCarbs) * 10.0) / 10.0)
            .plannedFatG(Math.round(plannedFat * 10.0) / 10.0)
            .actualFatG(Math.round(actualFat * 10.0) / 10.0)
            .fatGap(Math.round((actualFat - plannedFat) * 10.0) / 10.0)
            .plannedWaterMl(Math.round(plannedWaterMl * 10.0) / 10.0)
            .actualWaterMl(Math.round(actualWaterMl * 10.0) / 10.0)
            .waterGap(Math.round((actualWaterMl - plannedWaterMl) * 10.0) / 10.0)
            .adherencePercentage(adherence)
            .adherenceStatus(adherenceStatus)
            .loggedItems(logs.stream().map(this::toResponse).collect(Collectors.toList()))
            .difficultyReports(difficulties)
            .patientNotes(patientNotes)
            .clinicalReviewStatus("AUTOMATICALLY_SHARED_WITH_CARE_TEAM")
            .build();
    }

    public List<Map<String, Object>> getRecentFoods(Long patientUserId, int limit) {
        LocalDate to = LocalDate.now();
        LocalDate from = to.minusDays(45);
        List<FoodLog> logs = logRepo.findByPatientUserIdAndLogDateBetweenOrderByLogDateAscLogTimeAsc(patientUserId, from, to);
        Map<String, Map<String, Object>> seen = new LinkedHashMap<>();
        List<FoodLog> rev = new ArrayList<>(logs);
        Collections.reverse(rev);
        for (FoodLog l : rev) {
            if (l.getFoodName() == null || l.getFoodName().isBlank()) continue;
            String key = l.getFoodName().trim().toLowerCase(Locale.ROOT);
            if (!seen.containsKey(key)) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("foodItemId", l.getFoodItemId());
                m.put("foodName", l.getFoodName());
                m.put("quantityG", l.getQuantityG());
                m.put("calories", l.getCalories());
                m.put("proteinG", l.getProteinG());
                m.put("carbsG", l.getCarbsG());
                m.put("fatG", l.getFatG());
                m.put("fiberG", l.getFiberG());
                m.put("lastLoggedDate", l.getLogDate());
                seen.put(key, m);
                if (seen.size() >= limit) break;
            }
        }
        return new ArrayList<>(seen.values());
    }

    public Map<String, Object> getLoggingStreaks(Long patientUserId) {
        LocalDate today = LocalDate.now();
        LocalDate start = today.minusDays(90);
        Set<LocalDate> activeDates = new HashSet<>();
        for (FoodLog f : logRepo.findByPatientUserIdAndLogDateBetweenOrderByLogDateAscLogTimeAsc(patientUserId, start, today)) {
            if (f.getLogDate() != null) activeDates.add(f.getLogDate());
        }
        for (var w : waterLogRepo.findByPatientUserIdAndLogDateBetweenOrderByLogDateAscLogTimeAsc(patientUserId, start, today)) {
            if (w.getLogDate() != null) activeDates.add(w.getLogDate());
        }

        boolean loggedToday = activeDates.contains(today);
        int currentStreak = 0;
        LocalDate cursor = loggedToday ? today : today.minusDays(1);
        while (activeDates.contains(cursor)) {
            currentStreak++;
            cursor = cursor.minusDays(1);
        }

        List<LocalDate> sorted = activeDates.stream().sorted().collect(Collectors.toList());
        int longest = 0;
        int run = 0;
        LocalDate prev = null;
        for (LocalDate d : sorted) {
            if (prev != null && prev.plusDays(1).equals(d)) {
                run++;
            } else {
                run = 1;
            }
            longest = Math.max(longest, run);
            prev = d;
        }

        long activeLast30 = activeDates.stream().filter(d -> !d.isBefore(today.minusDays(29))).count();

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("currentStreakDays", currentStreak);
        out.put("longestStreakDays", longest);
        out.put("loggedToday", loggedToday);
        out.put("activeDaysLast30", activeLast30);
        return out;
    }

    private double[] computeUnifiedIntake(Long patientUserId, LocalDate date, List<FoodLog> logs, DietPlan approvedPlan) {
        Set<Long> completedMealIds = new HashSet<>();
        double cal = 0, prot = 0, carbs = 0, fat = 0, fib = 0;

        if (approvedPlan != null && approvedPlan.getId() != null && mealRepo != null && mealItemRepo != null) {
            List<DietPlanMeal> dayMeals = mealRepo.findByDietPlanIdAndPlanDateOrderBySortOrder(approvedPlan.getId(), date);
            List<Long> eatenMealIds = new ArrayList<>();
            for (DietPlanMeal m : dayMeals) {
                String st = m.getTrackingStatus() != null ? m.getTrackingStatus().toUpperCase(Locale.ROOT) : "";
                boolean isEaten = ("COMPLETED".equals(st) || m.isEaten()) && !"REPLACED".equals(st) && !"SKIPPED".equals(st);
                if (isEaten && m.getId() != null) {
                    completedMealIds.add(m.getId());
                    eatenMealIds.add(m.getId());
                }
            }
            if (!eatenMealIds.isEmpty()) {
                for (MealItem it : mealItemRepo.findByDietPlanMealIdIn(eatenMealIds)) {
                    if (it.getCalories() != null) cal += it.getCalories();
                    if (it.getProteinG() != null) prot += it.getProteinG();
                    if (it.getCarbsG() != null) carbs += it.getCarbsG();
                    if (it.getFatG() != null) fat += it.getFatG();
                    if (it.getFiberG() != null) fib += it.getFiberG();
                }
            }
        }

        if (logs != null) {
            for (FoodLog l : logs) {
                if (l.getDietPlanMealId() != null && completedMealIds.contains(l.getDietPlanMealId())) {
                    continue; // Already counted from COMPLETED DietPlanMeal items
                }
                if (l.getCalories() != null) cal += l.getCalories();
                if (l.getProteinG() != null) prot += l.getProteinG();
                if (l.getCarbsG() != null) carbs += l.getCarbsG();
                if (l.getFatG() != null) fat += l.getFatG();
                if (l.getFiberG() != null) fib += l.getFiberG();
            }
        }
        return new double[]{
            Math.round(cal * 10.0) / 10.0,
            Math.round(prot * 10.0) / 10.0,
            Math.round(carbs * 10.0) / 10.0,
            Math.round(fat * 10.0) / 10.0,
            Math.round(fib * 10.0) / 10.0
        };
    }

    private void assertMealBelongsToPatient(Long mealId, Long patientUserId) {
        if (mealId == null) return;
        DietPlanMeal meal = mealRepo.findById(mealId)
            .orElseThrow(() -> new ResourceNotFoundException("DietPlanMeal", mealId));
        if (meal.getDietPlan() == null || !patientUserId.equals(meal.getDietPlan().getPatientUserId())) {
            throw new com.nutrisphere.exception.ForbiddenException("Diet plan meal does not belong to this patient");
        }
    }

    private FoodLogResponse toResponse(FoodLog l) {
        FoodLogResponse r = new FoodLogResponse();
        r.setId(l.getId());
        r.setPatientUserId(l.getPatientUserId());
        r.setFoodItemId(l.getFoodItemId());
        r.setFoodName(l.getFoodName());
        r.setLogDate(l.getLogDate());
        r.setLogTime(l.getLogTime());
        r.setMealType(l.getMealType());
        r.setQuantityG(l.getQuantityG());
        r.setCalories(l.getCalories());
        r.setProteinG(l.getProteinG());
        r.setCarbsG(l.getCarbsG());
        r.setFatG(l.getFatG());
        r.setFiberG(l.getFiberG());
        r.setNotes(l.getNotes());
        r.setDietPlanMealId(l.getDietPlanMealId());
        r.setDifficultyReason(l.getDifficultyReason());
        r.setDifficultyRating(l.getDifficultyRating());
        r.setSymptomsReported(l.getSymptomsReported());
        return r;
    }
}
