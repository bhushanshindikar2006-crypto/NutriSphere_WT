package com.nutrisphere.intelligence.digitaltwin;

import com.nutrisphere.intelligence.adherence.AdherenceBarrierRepository;
import com.nutrisphere.intelligence.reality.RealityScoreRepository;
import com.nutrisphere.nutrition.dietplan.*;
import com.nutrisphere.nutrition.hydration.WaterLogRepository;
import com.nutrisphere.nutrition.logging.FoodLogRepository;
import com.nutrisphere.patient.PatientRepository;
import com.nutrisphere.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service @RequiredArgsConstructor
public class DigitalTwinService {
    private final PatientRepository patientRepo;
    private final UserRepository userRepo;
    private final FoodLogRepository logRepo;
    private final WaterLogRepository waterRepo;
    private final AdherenceBarrierRepository barrierRepo;
    private final DietPlanRepository planRepo;
    private final RealityScoreRepository realityScoreRepo;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.medical.condition.PatientConditionRepository patientConditionRepo;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.nutrition.progress.MeasurementRepository measurementRepo;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private DietPlanMealRepository mealRepo;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private MealItemRepository mealItemRepo;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private DigitalTwinRepository digitalTwinRepo;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.fasterxml.jackson.databind.ObjectMapper objectMapper;

    public DigitalTwinData buildDigitalTwin(Long patientUserId) {
        DigitalTwinData twin = new DigitalTwinData();
        twin.setPatientUserId(patientUserId);

        userRepo.findById(patientUserId).ifPresent(u -> twin.setPatientName(u.getFullName()));

        List<String> conditionNames = new ArrayList<>();
        patientRepo.findByUserId(patientUserId).ifPresent(p -> {
            twin.setCurrentWeightKg(p.getWeightKg());
            twin.setHeightCm(p.getHeightCm());
            if (p.getHeightCm() != null && p.getWeightKg() != null && p.getHeightCm() > 0) {
                double h = p.getHeightCm() / 100.0;
                twin.setBmi(Math.round((p.getWeightKg() / (h*h)) * 10.0) / 10.0);
            }
            twin.setBloodType(p.getBloodType());
            if (p.getDiagnosedConditions() != null && !p.getDiagnosedConditions().isBlank()) {
                Arrays.stream(p.getDiagnosedConditions().split("[,;]"))
                    .map(String::trim).filter(s -> !s.isEmpty()).forEach(conditionNames::add);
            }
        });
        if (patientConditionRepo != null) {
            try {
                patientConditionRepo.findByPatientUserIdAndActiveTrue(patientUserId).forEach(c -> {
                    if (c.getConditionName() != null && !c.getConditionName().isBlank() && !conditionNames.contains(c.getConditionName())) {
                        conditionNames.add(c.getConditionName());
                    }
                });
            } catch (Exception ignored) {}
        }
        twin.setConditions(conditionNames);

        if (measurementRepo != null) {
            try {
                List<DigitalTwinData.WeightRecord> wh = new ArrayList<>();
                var ms = measurementRepo.findByPatientUserIdOrderByMeasurementDateDesc(patientUserId);
                for (int i = Math.min(ms.size() - 1, 14); i >= 0; i--) {
                    var m = ms.get(i);
                    if (m.getMeasurementDate() != null && m.getWeightKg() != null) {
                        DigitalTwinData.WeightRecord wr = new DigitalTwinData.WeightRecord();
                        wr.setDate(m.getMeasurementDate());
                        wr.setWeightKg(m.getWeightKg());
                        wh.add(wr);
                    }
                }
                twin.setWeightHistory(wh);
            } catch (Exception ignored) {}
        }

        // Nutrition 7-day (combine COMPLETED plan meals + non-duplicate FoodLogs, divide by active logged days)
        LocalDate today = LocalDate.now();
        LocalDate weekAgo = today.minusDays(6);
        var logs = logRepo.findByPatientUserIdAndLogDateBetweenOrderByLogDateAscLogTimeAsc(patientUserId, weekAgo, today);

        DietPlan activePlan = planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.APPROVED)
            .or(() -> planRepo.findByPatientUserIdAndStatus(patientUserId, DietPlanStatus.APPROVED))
            .orElse(null);

        if (activePlan != null) {
            twin.setTargetCalories(activePlan.getTargetCalories());
            twin.setTargetProteinG(activePlan.getTargetProteinG());
            twin.setTargetCarbsG(activePlan.getTargetCarbsG());
            twin.setTargetFatG(activePlan.getTargetFatG());
            twin.setTargetWaterMl(activePlan.getTargetWaterMl());
        }

        Set<Long> completedMealIds = new HashSet<>();
        Map<LocalDate, DigitalTwinData.DailyNutrition> mealIntakeByDay = new LinkedHashMap<>();
        if (activePlan != null && activePlan.getId() != null && mealRepo != null && mealItemRepo != null) {
            var planMeals = mealRepo.findByDietPlanIdAndPlanDateBetweenOrderByPlanDateAscSortOrderAsc(activePlan.getId(), weekAgo, today);
            List<Long> eatenMealIds = new ArrayList<>();
            Map<Long, LocalDate> mealDateMap = new HashMap<>();
            for (DietPlanMeal m : planMeals) {
                String st = m.getTrackingStatus() != null ? m.getTrackingStatus().toUpperCase(Locale.ROOT) : "";
                boolean eaten = ("COMPLETED".equals(st) || m.isEaten()) && !"REPLACED".equals(st) && !"SKIPPED".equals(st);
                if (eaten && m.getId() != null) {
                    completedMealIds.add(m.getId());
                    eatenMealIds.add(m.getId());
                    if (m.getPlanDate() != null) mealDateMap.put(m.getId(), m.getPlanDate());
                }
            }
            if (!eatenMealIds.isEmpty()) {
                for (MealItem it : mealItemRepo.findByDietPlanMealIdIn(eatenMealIds)) {
                    LocalDate d = mealDateMap.getOrDefault(it.getDietPlanMeal().getId(), today);
                    DigitalTwinData.DailyNutrition dn = mealIntakeByDay.computeIfAbsent(d, k -> {
                        DigitalTwinData.DailyNutrition x = new DigitalTwinData.DailyNutrition();
                        x.setDate(k);
                        return x;
                    });
                    dn.setCalories(dn.getCalories() + (it.getCalories() != null ? it.getCalories() : 0));
                    dn.setProteinG(dn.getProteinG() + (it.getProteinG() != null ? it.getProteinG() : 0));
                    dn.setCarbsG(dn.getCarbsG() + (it.getCarbsG() != null ? it.getCarbsG() : 0));
                    dn.setFatG(dn.getFatG() + (it.getFatG() != null ? it.getFatG() : 0));
                }
            }
        }

        Map<LocalDate, Double> dailyFiber = new HashMap<>();
        Set<LocalDate> activeFoodDays = new LinkedHashSet<>(mealIntakeByDay.keySet());
        double totalCals = mealIntakeByDay.values().stream().mapToDouble(DigitalTwinData.DailyNutrition::getCalories).sum();
        double totalProt = mealIntakeByDay.values().stream().mapToDouble(DigitalTwinData.DailyNutrition::getProteinG).sum();
        double totalCarbs = mealIntakeByDay.values().stream().mapToDouble(DigitalTwinData.DailyNutrition::getCarbsG).sum();
        double totalFat = mealIntakeByDay.values().stream().mapToDouble(DigitalTwinData.DailyNutrition::getFatG).sum();
        double totalFib = 0.0;
        int effectiveFoodLogCount = completedMealIds.size();

        for (var l : logs) {
            if (l.getDietPlanMealId() != null && completedMealIds.contains(l.getDietPlanMealId())) {
                continue;
            }
            effectiveFoodLogCount++;
            LocalDate d = l.getLogDate() != null ? l.getLogDate() : today;
            activeFoodDays.add(d);
            totalCals += l.getCalories() != null ? l.getCalories() : 0.0;
            totalProt += l.getProteinG() != null ? l.getProteinG() : 0.0;
            totalCarbs += l.getCarbsG() != null ? l.getCarbsG() : 0.0;
            totalFat += l.getFatG() != null ? l.getFatG() : 0.0;
            totalFib += l.getFiberG() != null ? l.getFiberG() : 0.0;
            dailyFiber.merge(d, l.getFiberG() != null ? l.getFiberG() : 0.0, Double::sum);
        }

        twin.setTotalFoodLogs(effectiveFoodLogCount);
        int foodDayDivisor = activeFoodDays.size();
        if (foodDayDivisor > 0) {
            twin.setAvgDailyCalories(Math.round((totalCals / foodDayDivisor) * 10.0) / 10.0);
            twin.setAvgDailyProteinG(Math.round((totalProt / foodDayDivisor) * 10.0) / 10.0);
            twin.setAvgDailyCarbsG(Math.round((totalCarbs / foodDayDivisor) * 10.0) / 10.0);
            twin.setAvgDailyFatG(Math.round((totalFat / foodDayDivisor) * 10.0) / 10.0);
            twin.setAvgDailyFiberG(Math.round((totalFib / foodDayDivisor) * 10.0) / 10.0);
        }

        // Water 7-day (divide by active logged days when water entries exist)
        double totalWater = 0;
        int waterLoggedDays = 0;
        int waterLogCount = 0;
        Map<LocalDate, Double> waterByDay = new LinkedHashMap<>();
        for (int i = 0; i < 7; i++) {
            LocalDate day = today.minusDays(i);
            Double amount = waterRepo.sumAmountForDate(patientUserId, day);
            double amt = amount != null ? amount : 0.0;
            totalWater += amt;
            waterByDay.put(day, amt);
            int cnt = waterRepo.findByPatientUserIdAndLogDateOrderByLogTime(patientUserId, day).size();
            waterLogCount += cnt;
            if (amt > 0 || cnt > 0) waterLoggedDays++;
        }
        twin.setAvgDailyWaterMl(waterLoggedDays > 0 ? Math.round((totalWater / waterLoggedDays) * 10.0) / 10.0 : null);
        twin.setTotalWaterLogs(waterLogCount);

        // Compute TDEE baseline from patient anthropometrics when available
        Double estimatedTdee = null;
        var profOpt = patientRepo.findByUserId(patientUserId);
        if (profOpt.isPresent()) {
            var p = profOpt.get();
            if (p.getWeightKg() != null && p.getWeightKg() > 0 && p.getHeightCm() != null && p.getHeightCm() > 0 && p.getDateOfBirth() != null) {
                int age = java.time.Period.between(p.getDateOfBirth(), today).getYears();
                boolean isFem = p.getGender() == com.nutrisphere.common.enums.Gender.FEMALE;
                double bmr = (10.0 * p.getWeightKg()) + (6.25 * p.getHeightCm()) - (5.0 * age) + (isFem ? -161.0 : 5.0);
                double mult = 1.375;
                if (p.getActivityLevel() != null) {
                    switch (p.getActivityLevel()) {
                        case SEDENTARY -> mult = 1.2;
                        case LIGHTLY_ACTIVE -> mult = 1.375;
                        case MODERATELY_ACTIVE -> mult = 1.55;
                        case VERY_ACTIVE -> mult = 1.725;
                        case EXTRA_ACTIVE -> mult = 1.9;
                    }
                }
                estimatedTdee = bmr * mult;
            }
        }

        // 30-day energy-balance projection: Delta W = (CaloricIntake - TDEE) / 7700
        Double expenditureBaseline = estimatedTdee != null ? estimatedTdee : twin.getTargetCalories();
        if (expenditureBaseline != null && twin.getAvgDailyCalories() != null && twin.getCurrentWeightKg() != null) {
            double balance = expenditureBaseline - twin.getAvgDailyCalories();
            twin.setNetCaloricDeficit(Math.round(balance * 10.0) / 10.0);
            double currentW = twin.getCurrentWeightKg();
            double day1 = Math.round((currentW - (balance * 1.0 / 7700.0)) * 100.0) / 100.0;
            double day7 = Math.round((currentW - (balance * 7.0 / 7700.0)) * 100.0) / 100.0;
            double day14 = Math.round((currentW - (balance * 14.0 / 7700.0)) * 100.0) / 100.0;
            double day30 = Math.round((currentW - (balance * 30.0 / 7700.0)) * 100.0) / 100.0;
            twin.setProjectedWeight30Days(day30);

            Map<String, Double> curve = new LinkedHashMap<>();
            curve.put("Day 0 (Current)", currentW);
            curve.put("Day 1", day1);
            curve.put("Day 7", day7);
            curve.put("Day 14", day14);
            curve.put("Day 30", day30);
            twin.setWeightProjectionCurve(curve);

            if (twin.getTargetCalories() != null && twin.getTargetCalories() > 0) {
                double ratio = twin.getAvgDailyCalories() / twin.getTargetCalories();
                if (ratio < 0.70) {
                    twin.setMetabolicStatus("DEFICIT_WARNING");
                } else if (ratio > 1.30) {
                    twin.setMetabolicStatus("SURPLUS_WARNING");
                } else if (ratio >= 0.90 && ratio <= 1.10) {
                    twin.setMetabolicStatus("OPTIMAL");
                } else {
                    twin.setMetabolicStatus("STABLE");
                }
            } else {
                twin.setMetabolicStatus("INSUFFICIENT_DATA");
            }
        } else {
            twin.setMetabolicStatus("INSUFFICIENT_DATA");
        }

        // Adherence
        if (twin.getTargetCalories() != null && twin.getTargetCalories() > 0 && twin.getAvgDailyCalories() != null) {
            twin.setAdherencePercent(Math.min(100, Math.round((twin.getAvgDailyCalories() / twin.getTargetCalories()) * 1000.0) / 10.0));
        }

        // Barriers (active / unresolved only)
        var barriers = barrierRepo.findByPatientUserIdOrderByBarrierDateDesc(patientUserId)
            .stream().filter(b -> !b.isResolved()).toList();
        twin.setTotalBarriers(barriers.size());
        barrierRepo.countByBarrierType(patientUserId).stream()
            .max(Comparator.comparingLong(row -> (Long) row[1]))
            .ifPresent(row -> twin.setDominantBarrier((String) row[0]));

        // Nutrition history (daily breakdown combining COMPLETED meals + non-duplicate food logs)
        Map<LocalDate, DigitalTwinData.DailyNutrition> byDate = new LinkedHashMap<>();
        for (int i = 6; i >= 0; i--) {
            LocalDate d = today.minusDays(i);
            DigitalTwinData.DailyNutrition dn = new DigitalTwinData.DailyNutrition();
            dn.setDate(d);
            DigitalTwinData.DailyNutrition mealDn = mealIntakeByDay.get(d);
            if (mealDn != null) {
                dn.setCalories(mealDn.getCalories());
                dn.setProteinG(mealDn.getProteinG());
                dn.setCarbsG(mealDn.getCarbsG());
                dn.setFatG(mealDn.getFatG());
            }
            dn.setWaterMl(waterByDay.getOrDefault(d, 0.0));
            byDate.put(d, dn);
        }
        logs.forEach(l -> {
            if (l.getDietPlanMealId() != null && completedMealIds.contains(l.getDietPlanMealId())) {
                return;
            }
            byDate.computeIfPresent(l.getLogDate(), (d, dn) -> {
                dn.setCalories(dn.getCalories() + (l.getCalories() != null ? l.getCalories() : 0));
                dn.setProteinG(dn.getProteinG() + (l.getProteinG() != null ? l.getProteinG() : 0));
                dn.setCarbsG(dn.getCarbsG() + (l.getCarbsG() != null ? l.getCarbsG() : 0));
                dn.setFatG(dn.getFatG() + (l.getFatG() != null ? l.getFatG() : 0));
                return dn;
            });
        });
        twin.setNutritionHistory(new ArrayList<>(byDate.values()));

        // Reality Score
        realityScoreRepo.findFirstByPatientUserIdOrderByCreatedAtDesc(patientUserId).ifPresent(rs -> {
            twin.setLatestRealityScore(rs.getOverallScore());
            twin.setDimensionScores(new LinkedHashMap<>());
            twin.getDimensionScores().put("Food Availability", rs.getFoodAvailabilityScore());
            twin.getDimensionScores().put("Affordability", rs.getAffordabilityScore());
            twin.getDimensionScores().put("Cooking Complexity", rs.getCookingComplexityScore());
            twin.getDimensionScores().put("Preference", rs.getPreferenceScore());
            twin.getDimensionScores().put("Schedule", rs.getScheduleScore());
            twin.getDimensionScores().put("Accessibility", rs.getAccessibilityScore());
            twin.getDimensionScores().put("Historical Adherence", rs.getHistoricalAdherenceScore());
            twin.setRealityScoreInterpretation(rs.getOverallScore() != null && rs.getOverallScore() >= 75 ? "High Feasibility" :
                rs.getOverallScore() != null && rs.getOverallScore() >= 50 ? "Moderate Feasibility" : "Low Feasibility");
        });

        twin.setLastUpdated(LocalDateTime.now());
        return twin;
    }

    @org.springframework.transaction.annotation.Transactional
    public DigitalTwinData recalculateAndPersist(Long patientUserId) {
        DigitalTwinData twin = buildDigitalTwin(patientUserId);
        if (digitalTwinRepo != null && objectMapper != null) {
            try {
                NutritionDigitalTwin entity = digitalTwinRepo.findByPatientUserId(patientUserId)
                    .orElseGet(() -> NutritionDigitalTwin.builder().patientUserId(patientUserId).build());
                entity.setSnapshotJson(objectMapper.writeValueAsString(twin));
                entity.setLastUpdated(twin.getLastUpdated());
                digitalTwinRepo.save(entity);
            } catch (Exception ignored) {}
        }
        return twin;
    }
}
