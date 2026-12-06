package com.nutrisphere.intelligence.adaptive;

import com.nutrisphere.exception.BadRequestException;
import com.nutrisphere.exception.ForbiddenException;
import com.nutrisphere.exception.ResourceNotFoundException;
import com.nutrisphere.nutrition.dietplan.*;
import com.nutrisphere.intelligence.adherence.AdherenceBarrierRepository;
import com.nutrisphere.nutrition.hydration.WaterLogRepository;
import com.nutrisphere.nutrition.logging.FoodLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.*;

@Service
@RequiredArgsConstructor
public class AdaptiveEngineService {
    private final AdaptiveRecommendationRepository repo;
    private final FoodLogRepository logRepo;
    private final WaterLogRepository waterRepo;
    private final AdherenceBarrierRepository barrierRepo;
    private final DietPlanRepository planRepo;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private DietPlanService dietPlanService;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private DietPlanMealRepository mealRepo;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private MealItemRepository mealItemRepo;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.assignment.DietitianPatientRepository dietitianPatientRepo;

    @Transactional
    public List<AdaptiveRecommendation> generateRecommendations(Long patientUserId, Long dietPlanId) {
        if (patientUserId == null) {
            throw new BadRequestException("Patient is required");
        }

        LocalDate today = LocalDate.now();
        LocalDate weekAgo = today.minusDays(6);
        DietPlan plan = resolvePlan(patientUserId, dietPlanId);
        Long effectivePlanId = plan != null ? plan.getId() : null;

        var logs = logRepo.findByPatientUserIdAndLogDateBetweenOrderByLogDateAscLogTimeAsc(
            patientUserId, weekAgo, today);
        var barriers = barrierRepo.findByPatientUserIdAndBarrierDateBetween(
            patientUserId, weekAgo, today).stream().filter(b -> !b.isResolved()).toList();

        List<AdaptiveRecommendation> generated = new ArrayList<>();

        // Evaluate protein strictly over days with recorded food/meal intake (never average unlogged days as 0g)
        if (plan != null && plan.getTargetProteinG() != null && plan.getTargetProteinG() > 0) {
            Map<LocalDate, Double> dailyProtein = new LinkedHashMap<>();
            Set<Long> completedMealIds = new HashSet<>();
            if (effectivePlanId != null && mealRepo != null && mealItemRepo != null) {
                var meals = mealRepo.findByDietPlanIdAndPlanDateBetweenOrderByPlanDateAscSortOrderAsc(
                    effectivePlanId, weekAgo, today);
                List<Long> eatenIds = new ArrayList<>();
                Map<Long, LocalDate> mealDateMap = new HashMap<>();
                for (var m : meals) {
                    String st = m.getTrackingStatus() != null ? m.getTrackingStatus().toUpperCase(Locale.ROOT) : "";
                    boolean eaten = ("COMPLETED".equals(st) || m.isEaten()) && !"REPLACED".equals(st) && !"SKIPPED".equals(st);
                    if (eaten && m.getId() != null) {
                        completedMealIds.add(m.getId());
                        eatenIds.add(m.getId());
                        if (m.getPlanDate() != null) mealDateMap.put(m.getId(), m.getPlanDate());
                    }
                }
                if (!eatenIds.isEmpty()) {
                    for (var it : mealItemRepo.findByDietPlanMealIdIn(eatenIds)) {
                        LocalDate mDate = mealDateMap.getOrDefault(it.getDietPlanMeal().getId(), today);
                        dailyProtein.merge(mDate, it.getProteinG() != null ? it.getProteinG() : 0.0, Double::sum);
                    }
                }
            }
            for (var fl : logs) {
                if (fl.getDietPlanMealId() != null && completedMealIds.contains(fl.getDietPlanMealId())) {
                    continue;
                }
                LocalDate d = fl.getLogDate() != null ? fl.getLogDate() : today;
                dailyProtein.merge(d, fl.getProteinG() != null ? fl.getProteinG() : 0.0, Double::sum);
            }

            if (!dailyProtein.isEmpty()) {
                double avgProtein = dailyProtein.values().stream().mapToDouble(Double::doubleValue).average().orElse(0.0);
                if (avgProtein < plan.getTargetProteinG() * 0.7) {
                    addIfNotPending(generated, createRecommendation(patientUserId, effectivePlanId, "PROTEIN_DEFICIT",
                        "Low Protein Intake Detected",
                        "Average daily protein intake (" + String.format("%.1f", avgProtein) + "g over " + dailyProtein.size()
                            + " logged day(s)) is below 70% of the approved target (" + plan.getTargetProteinG() + "g). Consider a dietitian-reviewed adjustment.",
                        "Low protein intake over logged days in 7-day window",
                        "Review protein distribution and add appropriate protein sources",
                        "HIGH"));
                }
            }
        }

        // Evaluate hydration only across days where water intake was actually logged (never treat missing days as 0ml)
        int waterLoggedDays = 0;
        double sumWater = 0.0;
        for (int i = 0; i < 7; i++) {
            Double amount = waterRepo.sumAmountForDate(patientUserId, today.minusDays(i));
            if (amount != null && amount > 0) {
                sumWater += amount;
                waterLoggedDays++;
            }
        }
        if (waterLoggedDays > 0) {
            double avgWater = sumWater / waterLoggedDays;
            double targetWater = plan != null && plan.getTargetWaterMl() != null ? plan.getTargetWaterMl() : 0.0;
            if ((targetWater > 0 && avgWater < targetWater * 0.8) || (avgWater < 1500.0)) {
                addIfNotPending(generated, createRecommendation(patientUserId, effectivePlanId, "LOW_HYDRATION",
                    "Low Hydration Pattern",
                    "Average water intake of " + String.format("%.0f", avgWater) +
                        "ml/day is below clinical hydration threshold (" + String.format("%.0f", targetWater > 0 ? Math.min(targetWater * 0.8, 1500.0) : 1500.0) + "ml/day).",
                    "Consistently low water intake over logged days",
                    "Use hydration reminders and distribute fluids across the day within the approved plan",
                    "MEDIUM"));
            }
        }

        // Frequent barriers.
        if (barriers.size() >= 3) {
            Map<String, Long> barrierCount = new HashMap<>();
            barriers.forEach(b -> barrierCount.merge(b.getBarrierType(), 1L, Long::sum));
            String dominant = barrierCount.entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .map(Map.Entry::getKey).orElse("");

            if (!dominant.isEmpty()) {
                addIfNotPending(generated, createRecommendation(patientUserId, effectivePlanId, "BARRIER_PATTERN",
                    "Recurring Adherence Barrier: " + dominant,
                    "Barrier '" + dominant + "' was detected " + barrierCount.get(dominant) +
                        " times in the last 7 days. Review the affected meals before changing the approved plan.",
                    "Recurring " + dominant + " barrier",
                    "Review affected meals and consider clinically appropriate alternatives",
                    "HIGH"));
            }
        }

        if (!generated.isEmpty()) {
            repo.saveAll(generated);
        }
        return generated;
    }

    private DietPlan resolvePlan(Long patientUserId, Long dietPlanId) {
        DietPlan plan;
        if (dietPlanId != null) {
            plan = planRepo.findById(dietPlanId)
                .orElseThrow(() -> new ResourceNotFoundException("DietPlan", dietPlanId));
            if (!patientUserId.equals(plan.getPatientUserId())) {
                throw new ForbiddenException("Diet plan does not belong to this patient");
            }
        } else {
            plan = planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.APPROVED)
                .or(() -> planRepo.findByPatientUserIdAndStatus(patientUserId, DietPlanStatus.APPROVED))
                .orElse(null);
        }

        if (plan != null && plan.getStatus() != DietPlanStatus.APPROVED) {
            throw new BadRequestException("Adaptive analysis requires an approved diet plan");
        }
        return plan;
    }

    public void assertPlanBelongsToPatient(Long dietPlanId, Long patientUserId) {
        resolvePlan(patientUserId, dietPlanId);
    }

    public Long getPatientUserIdForPlan(Long dietPlanId) {
        return planRepo.findById(dietPlanId)
            .orElseThrow(() -> new ResourceNotFoundException("DietPlan", dietPlanId))
            .getPatientUserId();
    }

    public Long getPatientUserIdForRecommendation(Long recommendationId) {
        return repo.findById(recommendationId)
            .orElseThrow(() -> new ResourceNotFoundException("Recommendation", recommendationId))
            .getPatientUserId();
    }

    public List<AdaptiveRecommendation> getPendingReviews(Long dietPlanId) {
        return repo.findByDietPlanIdOrderByCreatedAtDesc(dietPlanId)
            .stream()
            .filter(r -> r.getStatus() == AdaptiveRecommendationStatus.PENDING_REVIEW)
            .toList();
    }

    public List<AdaptiveRecommendation> getForPatient(Long patientUserId) {
        return repo.findByPatientUserIdOrderByCreatedAtDesc(patientUserId);
    }

    public List<AdaptiveRecommendation> getPendingForDietitianCohort(Long dietitianUserId) {
        if (dietitianPatientRepo == null || dietitianUserId == null) {
            return Collections.emptyList();
        }
        List<Long> patientIds = dietitianPatientRepo.findByDietitianUserIdAndActiveTrue(dietitianUserId)
            .stream().map(com.nutrisphere.assignment.DietitianPatient::getPatientUserId).toList();
        if (patientIds.isEmpty()) return Collections.emptyList();
        List<AdaptiveRecommendation> pending = new ArrayList<>();
        for (Long pid : patientIds) {
            repo.findByPatientUserIdAndStatus(pid, AdaptiveRecommendationStatus.PENDING_REVIEW)
                .forEach(pending::add);
        }
        pending.sort(Comparator.comparing(AdaptiveRecommendation::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())));
        return pending;
    }

    public List<AdaptiveRecommendation> getAllPending() {
        return repo.findByStatusOrderByCreatedAtDesc(AdaptiveRecommendationStatus.PENDING_REVIEW);
    }

    @Transactional
    public AdaptiveRecommendation reviewRecommendation(Long recId, Long dietitianUserId, boolean approved, String notes) {
        AdaptiveRecommendation rec = repo.findById(recId)
            .orElseThrow(() -> new ResourceNotFoundException("Recommendation", recId));
        rec.setStatus(approved ? AdaptiveRecommendationStatus.APPROVED : AdaptiveRecommendationStatus.REJECTED);
        rec.setReviewedByUserId(dietitianUserId);
        if (notes != null && !notes.isBlank()) {
            rec.setReviewNotes(notes.trim());
        }
        rec.setReviewedAt(java.time.LocalDateTime.now());
        return repo.save(rec);
    }

    @Transactional
    public AdaptiveRecommendation implementRecommendation(Long recId, Long dietitianUserId, String customAdjustmentNotes) {
        AdaptiveRecommendation rec = repo.findById(recId)
            .orElseThrow(() -> new ResourceNotFoundException("Recommendation", recId));
        if (rec.getStatus() != AdaptiveRecommendationStatus.APPROVED) {
            throw new BadRequestException("Recommendation must be explicitly approved before implementation (current status: " + rec.getStatus() + ").");
        }
        if (dietPlanService != null) {
            DietPlan basePlan = rec.getDietPlanId() != null
                ? planRepo.findById(rec.getDietPlanId()).orElse(null)
                : planRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(rec.getPatientUserId(), DietPlanStatus.APPROVED).orElse(null);
            if (basePlan != null) {
                String summary = (customAdjustmentNotes != null && !customAdjustmentNotes.isBlank())
                    ? customAdjustmentNotes.trim()
                    : "Adaptive adjustment: " + rec.getTitle();
                dietPlanService.createPlanVersion(basePlan, dietitianUserId, summary);
            }
        }
        rec.setStatus(AdaptiveRecommendationStatus.IMPLEMENTED);
        rec.setReviewedByUserId(dietitianUserId);
        if (customAdjustmentNotes != null && !customAdjustmentNotes.isBlank()) {
            rec.setSuggestedChanges(customAdjustmentNotes.trim());
            rec.setReviewNotes(customAdjustmentNotes.trim());
        }
        rec.setReviewedAt(java.time.LocalDateTime.now());
        return repo.save(rec);
    }

    private void addIfNotPending(List<AdaptiveRecommendation> generated, AdaptiveRecommendation candidate) {
        boolean alreadyPending = repo.findByPatientUserIdAndStatus(candidate.getPatientUserId(), AdaptiveRecommendationStatus.PENDING_REVIEW)
            .stream()
            .anyMatch(existing ->
                Objects.equals(existing.getDietPlanId(), candidate.getDietPlanId()) &&
                Objects.equals(existing.getRecommendationType(), candidate.getRecommendationType()));
        if (!alreadyPending) {
            generated.add(candidate);
        }
    }

    private AdaptiveRecommendation createRecommendation(Long patientUserId, Long dietPlanId, String type,
            String title, String desc, String issues, String suggested, String priority) {
        return AdaptiveRecommendation.builder()
            .patientUserId(patientUserId).dietPlanId(dietPlanId)
            .recommendationType(type).title(title).description(desc)
            .detectedIssues(issues).suggestedChanges(suggested).priority(priority)
            .build();
    }
}
