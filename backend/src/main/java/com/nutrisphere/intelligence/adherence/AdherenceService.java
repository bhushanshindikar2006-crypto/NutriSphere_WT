package com.nutrisphere.intelligence.adherence;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;
import com.nutrisphere.assignment.DietitianPatient;
import com.nutrisphere.assignment.DietitianPatientRepository;
import com.nutrisphere.exception.*;
import com.nutrisphere.nutrition.dietplan.DietPlan;
import com.nutrisphere.nutrition.dietplan.DietPlanMeal;
import com.nutrisphere.nutrition.dietplan.DietPlanMealRepository;
import com.nutrisphere.nutrition.dietplan.DietPlanRepository;
import com.nutrisphere.nutrition.dietplan.DietPlanStatus;
import com.nutrisphere.nutrition.logging.FoodLogRepository;
import com.nutrisphere.nutrition.logging.MealDeviation;
import com.nutrisphere.nutrition.logging.MealDeviationRepository;
import org.springframework.beans.factory.annotation.Autowired;
@Service @RequiredArgsConstructor
public class AdherenceService {
    private final AdherenceBarrierRepository barrierRepo;
    private final DietPlanMealRepository mealRepo;

    @Autowired(required = false)
    private DietitianPatientRepository dietitianPatientRepo;
    @Autowired(required = false)
    private DietPlanRepository dietPlanRepo;
    @Autowired(required = false)
    private FoodLogRepository foodLogRepo;
    @Autowired(required = false)
    private MealDeviationRepository deviationRepo;

    @Transactional
    public AdherenceBarrier recordBarrier(Long patientUserId, String barrierType, LocalDate date,
                                          String mealType, String description, Long dietPlanMealId) {
        AdherenceBarrier b = AdherenceBarrier.builder()
            .patientUserId(patientUserId).barrierType(barrierType)
            .barrierDate(date).mealType(mealType)
            .description(description).dietPlanMealId(dietPlanMealId)
            .build();
        if (dietPlanMealId != null) {
            DietPlanMeal meal = mealRepo.findById(dietPlanMealId)
                .orElseThrow(() -> new ResourceNotFoundException("DietPlanMeal", dietPlanMealId));
            if (meal.getDietPlan() == null || !patientUserId.equals(meal.getDietPlan().getPatientUserId())) {
                throw new ForbiddenException("Diet plan meal does not belong to this patient");
            }
        }
        return barrierRepo.save(b);
    }

    public BarrierAnalysisResult analyze(Long patientUserId) {
        BarrierAnalysisResult result = new BarrierAnalysisResult();
        result.setPatientUserId(patientUserId);
        List<AdherenceBarrier> all = barrierRepo.findByPatientUserIdOrderByBarrierDateDesc(patientUserId)
            .stream().filter(b -> !b.isResolved()).toList();
        result.setTotalBarriers(all.size());

        List<Object[]> counts = barrierRepo.countByBarrierType(patientUserId);
        Map<String, Long> countMap = new LinkedHashMap<>();
        Map<String, Double> pctMap = new LinkedHashMap<>();
        for (Object[] row : counts) {
            countMap.put((String) row[0], (Long) row[1]);
        }
        result.setCountByType(countMap);

        long total = all.size();
        countMap.forEach((k, v) -> pctMap.put(k, total > 0 ? Math.round((v * 100.0 / total) * 10.0) / 10.0 : 0));
        result.setPercentByType(pctMap);

        if (!countMap.isEmpty()) {
            result.setDominantBarrier(countMap.keySet().iterator().next());
        }
        result.setRecurringBarriers(countMap.entrySet().stream()
            .filter(e -> e.getValue() >= 3)
            .map(Map.Entry::getKey)
            .collect(Collectors.toList()));

        return result;
    }

    public List<AdherenceBarrier> getBarriers(Long patientUserId) {
        return barrierRepo.findByPatientUserIdOrderByBarrierDateDesc(patientUserId);
    }

    public AdherenceBarrier getBarrier(Long barrierId) {
        return barrierRepo.findById(barrierId)
            .orElseThrow(() -> new ResourceNotFoundException("AdherenceBarrier", barrierId));
    }

    @Transactional
    public void resolveBarrier(Long barrierId) {
        resolveBarrier(barrierId, null, "Marked resolved");
    }

    @Transactional
    public AdherenceBarrier resolveBarrier(Long barrierId, Long resolverUserId, String notes) {
        AdherenceBarrier barrier = getBarrier(barrierId);
        barrier.setResolved(true);
        barrier.setResolvedAt(java.time.LocalDateTime.now());
        if (resolverUserId != null) {
            barrier.setResolvedByUserId(resolverUserId);
        }
        if (notes != null && !notes.isBlank()) {
            barrier.setResolutionNotes(notes.trim());
        }
        return barrierRepo.save(barrier);
    }

    public BarrierAnalysisResult analyzeBarriers(Long patientUserId) {
        return analyze(patientUserId);
    }

    public Map<String, Object> getCohortAdherence(Long dietitianUserId) {
        if (dietitianPatientRepo == null || dietPlanRepo == null) {
            return null;
        }
        List<Long> patientIds = dietitianPatientRepo.findByDietitianUserIdAndActiveTrue(dietitianUserId)
            .stream().map(DietitianPatient::getPatientUserId).toList();
        if (patientIds.isEmpty()) {
            return null;
        }

        LocalDate today = LocalDate.now();
        LocalDate start = today.minusDays(13);

        List<Double> patientAdherences = new ArrayList<>();
        Map<LocalDate, List<Double>> dailyScores = new TreeMap<>();
        for (int i = 0; i <= 13; i++) {
            dailyScores.put(start.plusDays(i), new ArrayList<>());
        }

        for (Long pid : patientIds) {
            DietPlan plan = dietPlanRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(pid, DietPlanStatus.APPROVED)
                .orElse(null);
            if (plan == null) continue;

            List<DietPlanMeal> meals = mealRepo.findByDietPlanIdAndPlanDateBetweenOrderByPlanDateAscSortOrderAsc(
                plan.getId(), start, today)
                .stream()
                .filter(m -> m.getPlanDate() == null || !m.getPlanDate().isAfter(today))
                .toList();

            if (!meals.isEmpty()) {
                Map<LocalDate, List<DietPlanMeal>> byDay = meals.stream()
                    .filter(m -> m.getPlanDate() != null)
                    .collect(Collectors.groupingBy(DietPlanMeal::getPlanDate));
                long totalSched = meals.size();
                long totalEaten = meals.stream().filter(m -> {
                    String st = m.getTrackingStatus() != null ? m.getTrackingStatus().toUpperCase() : "";
                    return ("COMPLETED".equals(st) || m.isEaten()) && !"REPLACED".equals(st) && !"SKIPPED".equals(st);
                }).count();
                double pct = Math.round(((double) totalEaten / totalSched) * 1000.0) / 10.0;
                patientAdherences.add(pct);

                byDay.forEach((d, dm) -> {
                    long eaten = dm.stream().filter(m -> {
                        String st = m.getTrackingStatus() != null ? m.getTrackingStatus().toUpperCase() : "";
                        return ("COMPLETED".equals(st) || m.isEaten()) && !"REPLACED".equals(st) && !"SKIPPED".equals(st);
                    }).count();
                    dailyScores.computeIfPresent(d, (k, list) -> {
                        list.add(Math.round(((double) eaten / dm.size()) * 1000.0) / 10.0);
                        return list;
                    });
                });
            } else if (foodLogRepo != null && plan.getTargetCalories() != null && plan.getTargetCalories() > 0) {
                var logs = foodLogRepo.findByPatientUserIdAndLogDateBetweenOrderByLogDateAscLogTimeAsc(pid, start, today);
                if (!logs.isEmpty()) {
                    Map<LocalDate, Double> calByDay = new HashMap<>();
                    logs.forEach(l -> calByDay.merge(l.getLogDate(), l.getCalories() != null ? l.getCalories() : 0.0, Double::sum));
                    double avgPct = calByDay.values().stream()
                        .mapToDouble(c -> Math.min(100.0, (c / plan.getTargetCalories()) * 100.0))
                        .average().orElse(0.0);
                    patientAdherences.add(Math.round(avgPct * 10.0) / 10.0);
                    calByDay.forEach((d, cal) -> dailyScores.computeIfPresent(d, (k, list) -> {
                        list.add(Math.round(Math.min(100.0, (cal / plan.getTargetCalories()) * 100.0) * 10.0) / 10.0);
                        return list;
                    }));
                }
            }
        }

        if (patientAdherences.isEmpty()) {
            return null;
        }

        double avgCohort = Math.round(patientAdherences.stream().mapToDouble(Double::doubleValue).average().orElse(0.0) * 10.0) / 10.0;
        long highCount = patientAdherences.stream().filter(a -> a >= 80.0).count();
        long riskCount = patientAdherences.stream().filter(a -> a < 60.0).count();

        List<Map<String, Object>> history = new ArrayList<>();
        dailyScores.forEach((d, list) -> {
            if (!list.isEmpty()) {
                double dayAvg = Math.round(list.stream().mapToDouble(Double::doubleValue).average().orElse(0.0) * 10.0) / 10.0;
                Map<String, Object> pt = new LinkedHashMap<>();
                pt.put("date", d.toString());
                pt.put("score", dayAvg);
                history.add(pt);
            }
        });

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("avgCohortAdherence", avgCohort);
        summary.put("highAdherenceCount", highCount);
        summary.put("atRiskCount", riskCount);
        summary.put("adherenceHistory", history);
        return summary;
    }

    public List<MealDeviation> getPatientDeviations(Long patientUserId) {
        return deviationRepo != null
            ? deviationRepo.findByPatientUserIdOrderByDeviationDateDesc(patientUserId)
            : Collections.emptyList();
    }
}
