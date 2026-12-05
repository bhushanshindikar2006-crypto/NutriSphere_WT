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

        // Nutrition 7-day
        LocalDate today = LocalDate.now();
        LocalDate weekAgo = today.minusDays(6);
        var logs = logRepo.findByPatientUserIdAndLogDateBetweenOrderByLogDateAscLogTimeAsc(patientUserId, weekAgo, today);

        twin.setTotalFoodLogs(logs.size());
        int waterLogCount = 0;
        if (!logs.isEmpty()) {
            twin.setAvgDailyCalories(logs.stream().mapToDouble(l -> l.getCalories() != null ? l.getCalories() : 0).sum() / 7.0);
            twin.setAvgDailyProteinG(logs.stream().mapToDouble(l -> l.getProteinG() != null ? l.getProteinG() : 0).sum() / 7.0);
            twin.setAvgDailyCarbsG(logs.stream().mapToDouble(l -> l.getCarbsG() != null ? l.getCarbsG() : 0).sum() / 7.0);
            twin.setAvgDailyFatG(logs.stream().mapToDouble(l -> l.getFatG() != null ? l.getFatG() : 0).sum() / 7.0);
            twin.setAvgDailyFiberG(logs.stream().mapToDouble(l -> l.getFiberG() != null ? l.getFiberG() : 0).sum() / 7.0);
        }

        // Water 7-day
        double totalWater = 0;
        Map<LocalDate, Double> waterByDay = new LinkedHashMap<>();
        for (int i=0; i<7; i++) {
            LocalDate day = today.minusDays(i);
            Double amount = waterRepo.sumAmountForDate(patientUserId, day);
            double amt = amount != null ? amount : 0.0;
            totalWater += amt;
            waterByDay.put(day, amt);
            waterLogCount += waterRepo.findByPatientUserIdAndLogDateOrderByLogTime(patientUserId, day).size();
        }
        twin.setAvgDailyWaterMl(totalWater / 7.0);
        twin.setTotalWaterLogs(waterLogCount);

        // Diet plan targets
        planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.APPROVED)
            .or(() -> planRepo.findByPatientUserIdAndStatus(patientUserId, DietPlanStatus.APPROVED))
            .ifPresent(plan -> {
            twin.setTargetCalories(plan.getTargetCalories());
            twin.setTargetProteinG(plan.getTargetProteinG());
            twin.setTargetCarbsG(plan.getTargetCarbsG());
            twin.setTargetFatG(plan.getTargetFatG());
            twin.setTargetWaterMl(plan.getTargetWaterMl());
        });

        // 30-day energy-balance projection per Specification Sections 33 & 34:
        // Delta W = sum(CaloricIntake - TDEE) / 7700
        if (twin.getTargetCalories() != null && twin.getAvgDailyCalories() != null && twin.getCurrentWeightKg() != null) {
            double balance = twin.getTargetCalories() - twin.getAvgDailyCalories();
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

            // Metabolic Status per Section 34: OPTIMAL, STABLE, DEFICIT_WARNING, SURPLUS_WARNING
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
            twin.setMetabolicStatus("STABLE");
        }

        // Adherence
        if (twin.getTargetCalories() != null && twin.getTargetCalories() > 0 && twin.getAvgDailyCalories() != null) {
            twin.setAdherencePercent(Math.min(100, (twin.getAvgDailyCalories() / twin.getTargetCalories()) * 100));
        }

        // Barriers
        var barriers = barrierRepo.findByPatientUserIdOrderByBarrierDateDesc(patientUserId);
        twin.setTotalBarriers(barriers.size());
        barrierRepo.countByBarrierType(patientUserId).stream()
            .max(Comparator.comparingLong(row -> (Long) row[1]))
            .ifPresent(row -> twin.setDominantBarrier((String) row[0]));

        // Nutrition history (daily breakdown)
        Map<LocalDate, DigitalTwinData.DailyNutrition> byDate = new LinkedHashMap<>();
        for (int i=6; i>=0; i--) {
            LocalDate d = today.minusDays(i);
            DigitalTwinData.DailyNutrition dn = new DigitalTwinData.DailyNutrition();
            dn.setDate(d);
            dn.setWaterMl(waterByDay.getOrDefault(d, 0.0));
            byDate.put(d, dn);
        }
        logs.forEach(l -> {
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
}
