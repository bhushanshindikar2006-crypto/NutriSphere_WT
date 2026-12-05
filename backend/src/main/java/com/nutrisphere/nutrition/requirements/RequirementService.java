package com.nutrisphere.nutrition.requirements;

import com.nutrisphere.common.enums.ActivityLevel;
import com.nutrisphere.common.enums.Gender;
import com.nutrisphere.medical.laboratory.LaboratoryReportRepository;
import com.nutrisphere.medical.laboratory.LaboratoryValue;
import com.nutrisphere.medical.laboratory.LaboratoryValueRepository;
import com.nutrisphere.medical.laboratory.StructuredLabAnalyzer;
import com.nutrisphere.medical.laboratory.dto.LabFindingDto;
import com.nutrisphere.nutrition.dietplan.DietPlan;
import com.nutrisphere.nutrition.dietplan.DietPlanMeal;
import com.nutrisphere.nutrition.dietplan.DietPlanMealRepository;
import com.nutrisphere.nutrition.dietplan.DietPlanRepository;
import com.nutrisphere.nutrition.dietplan.DietPlanStatus;
import com.nutrisphere.nutrition.dietplan.MealItem;
import com.nutrisphere.nutrition.dietplan.MealItemRepository;
import com.nutrisphere.nutrition.requirements.dto.*;
import com.nutrisphere.patient.PatientProfile;
import com.nutrisphere.patient.PatientRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.Period;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class RequirementService {

    private final RequirementRepository repo;
    private final RequirementCalculator calculator;
    private final PatientRepository patientRepo;
    private final LaboratoryReportRepository labReportRepo;
    private final LaboratoryValueRepository labValueRepo;
    private final DietPlanRepository dietPlanRepo;
    private final DietPlanMealRepository dietPlanMealRepo;
    private final MealItemRepository mealItemRepo;
    private final StructuredLabAnalyzer labAnalyzer;

    public RequirementService(RequirementRepository repo, RequirementCalculator calculator) {
        this(repo, calculator, null, null, null, null, null, null, new StructuredLabAnalyzer());
    }

    @Autowired
    public RequirementService(
            RequirementRepository repo,
            RequirementCalculator calculator,
            @Autowired(required = false) PatientRepository patientRepo,
            @Autowired(required = false) LaboratoryReportRepository labReportRepo,
            @Autowired(required = false) LaboratoryValueRepository labValueRepo,
            @Autowired(required = false) DietPlanRepository dietPlanRepo,
            @Autowired(required = false) DietPlanMealRepository dietPlanMealRepo,
            @Autowired(required = false) MealItemRepository mealItemRepo,
            @Autowired(required = false) StructuredLabAnalyzer labAnalyzer) {
        this.repo = repo;
        this.calculator = calculator;
        this.patientRepo = patientRepo;
        this.labReportRepo = labReportRepo;
        this.labValueRepo = labValueRepo;
        this.dietPlanRepo = dietPlanRepo;
        this.dietPlanMealRepo = dietPlanMealRepo;
        this.mealItemRepo = mealItemRepo;
        this.labAnalyzer = labAnalyzer != null ? labAnalyzer : new StructuredLabAnalyzer();
    }

    public RequirementResponse calculate(RequirementCalculationRequest req) {
        return calculator.calculate(req);
    }

    @Transactional(readOnly = true)
    public RequirementResponse getDetailedForPatient(Long patientUserId) {
        PatientProfile profile = patientRepo != null ? patientRepo.findByUserId(patientUserId).orElse(null) : null;

        double weight = (profile != null && profile.getWeightKg() != null && profile.getWeightKg() > 20)
            ? profile.getWeightKg() : 65.0;
        double height = (profile != null && profile.getHeightCm() != null && profile.getHeightCm() > 50)
            ? profile.getHeightCm() : 165.0;
        int age = 28;
        if (profile != null && profile.getDateOfBirth() != null) {
            age = Math.max(1, Period.between(profile.getDateOfBirth(), LocalDate.now()).getYears());
        }
        Gender gender = (profile != null && profile.getGender() != null) ? profile.getGender() : Gender.FEMALE;
        ActivityLevel activity = (profile != null && profile.getActivityLevel() != null) ? profile.getActivityLevel() : ActivityLevel.MODERATELY_ACTIVE;
        String goal = (profile != null && profile.getHealthGoals() != null && !profile.getHealthGoals().isBlank()) ? profile.getHealthGoals() : "MAINTENANCE";

        List<String> conditions = new ArrayList<>();
        if (profile != null) {
            if (profile.getDiagnosedConditions() != null && !profile.getDiagnosedConditions().isBlank()) {
                conditions.add(profile.getDiagnosedConditions());
            }
            if (profile.getBloodPressure() != null && !profile.getBloodPressure().isBlank()) {
                String bp = profile.getBloodPressure().replaceAll("[^0-9/]", "");
                if (bp.contains("/")) {
                    try {
                        int sys = Integer.parseInt(bp.split("/")[0]);
                        if (sys >= 130) conditions.add("Hypertension / Elevated BP (" + profile.getBloodPressure() + ")");
                    } catch (Exception ignored) {}
                }
            }
        }

        // Structured deficiency & abnormal-value detection across confirmed stored lab values
        List<LabFindingDto> findings = new ArrayList<>();
        List<String> deficiencies = new ArrayList<>();
        List<String> labAbnormalFlags = new ArrayList<>();
        if (labReportRepo != null && labValueRepo != null) {
            var reports = labReportRepo.findByPatientUserIdOrderByReportDateDesc(patientUserId);
            for (var rep : reports) {
                List<LaboratoryValue> values = labValueRepo.findByReportId(rep.getId());
                List<LabFindingDto> reportFindings = labAnalyzer.analyzeValues(values, gender);
                findings.addAll(reportFindings);
                for (LabFindingDto f : reportFindings) {
                    if (!"NORMAL".equals(f.getSeverity())) {
                        labAbnormalFlags.add(f.getSummary());
                        if ("DEFICIENCY".equals(f.getSeverity()) || "LOW".equals(f.getSeverity())
                                || f.getParameterName().toLowerCase().contains("glucose")
                                || f.getParameterName().toLowerCase().contains("hba1c")
                                || f.getParameterName().toLowerCase().contains("ldl")) {
                            deficiencies.add(f.getSummary());
                        }
                    }
                }
            }
        }

        RequirementCalculationRequest calcReq = RequirementCalculationRequest.builder()
            .patientUserId(patientUserId)
            .weightKg(weight)
            .heightCm(height)
            .ageYears(age)
            .gender(gender)
            .activityLevel(activity)
            .goal(goal)
            .formula("MIFFLIN_ST_JEOR")
            .conditions(conditions)
            .deficiencies(deficiencies)
            .build();

        RequirementResponse response = calculator.calculate(calcReq);
        response.setPatientUserId(patientUserId);
        response.setStructuredLabFindings(findings);
        if (!labAbnormalFlags.isEmpty()) {
            List<String> mergedFlags = new ArrayList<>(response.getAbnormalFlags() != null ? response.getAbnormalFlags() : List.of());
            for (String f : labAbnormalFlags) {
                if (!mergedFlags.contains(f)) mergedFlags.add(f);
            }
            response.setAbnormalFlags(mergedFlags);
        }

        repo.findFirstByPatientUserIdAndActiveTrue(patientUserId).ifPresent(saved -> {
            response.setId(saved.getId());
            if (saved.getCaloriesTarget() != null) response.setCaloriesTarget(saved.getCaloriesTarget());
            if (saved.getProteinGTarget() != null) response.setProteinGTarget(saved.getProteinGTarget());
            if (saved.getCarbsGTarget() != null) response.setCarbsGTarget(saved.getCarbsGTarget());
            if (saved.getFatGTarget() != null) response.setFatGTarget(saved.getFatGTarget());
            if (saved.getFiberGTarget() != null) response.setFiberGTarget(saved.getFiberGTarget());
            if (saved.getWaterMlTarget() != null) response.setWaterMlTarget(saved.getWaterMlTarget());
            if (saved.getNotes() != null && !saved.getNotes().isBlank()) response.setNotes(saved.getNotes());
        });

        populateActualsFromStoredPlan(patientUserId, response);
        return response;
    }

    private void populateActualsFromStoredPlan(Long patientUserId, RequirementResponse response) {
        if (dietPlanRepo == null || dietPlanMealRepo == null || mealItemRepo == null || response.getNutrientBreakdown() == null) return;

        DietPlan plan = dietPlanRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.APPROVED)
            .orElse(null);
        if (plan == null) return;

        List<DietPlanMeal> meals = dietPlanMealRepo.findByDietPlanIdOrderBySortOrder(plan.getId());
        if (meals == null || meals.isEmpty()) return;

        List<Long> mealIds = meals.stream().map(DietPlanMeal::getId).toList();
        Map<Long, List<MealItem>> itemsByMeal = mealItemRepo.findByDietPlanMealIdIn(mealIds).stream()
            .collect(Collectors.groupingBy(it -> it.getDietPlanMeal().getId()));

        Map<String, double[]> dayTotals = new HashMap<>(); // [cal, pro, carb, fat, fib, sod, hasFibOrSodCount]
        for (DietPlanMeal m : meals) {
            List<MealItem> items = itemsByMeal.getOrDefault(m.getId(), List.of());
            String dayKey = m.getPlanDate() != null ? m.getPlanDate().toString() : "PLAN_DAY";
            double[] tot = dayTotals.computeIfAbsent(dayKey, k -> new double[7]);
            for (MealItem it : items) {
                tot[0] += it.getCalories() != null ? it.getCalories() : 0.0;
                tot[1] += it.getProteinG() != null ? it.getProteinG() : 0.0;
                tot[2] += it.getCarbsG() != null ? it.getCarbsG() : 0.0;
                tot[3] += it.getFatG() != null ? it.getFatG() : 0.0;
                if (it.getFiberG() != null) {
                    tot[4] += it.getFiberG();
                    tot[6] += 1;
                }
                if (it.getSodiumMg() != null) {
                    tot[5] += it.getSodiumMg();
                    tot[6] += 1;
                }
            }
        }
        if (dayTotals.isEmpty()) return;
        int days = dayTotals.size();
        double avgCal = 0, avgPro = 0, avgCarb = 0, avgFat = 0, avgFib = 0, avgSod = 0, microTracked = 0;
        for (double[] d : dayTotals.values()) {
            avgCal += d[0]; avgPro += d[1]; avgCarb += d[2]; avgFat += d[3]; avgFib += d[4]; avgSod += d[5]; microTracked += d[6];
        }

        Map<String, Double> computed = new HashMap<>();
        computed.put("calories", Math.round(avgCal / days * 10.0) / 10.0);
        computed.put("protein", Math.round(avgPro / days * 10.0) / 10.0);
        computed.put("carbs", Math.round(avgCarb / days * 10.0) / 10.0);
        computed.put("fat", Math.round(avgFat / days * 10.0) / 10.0);
        if (microTracked > 0) {
            if (avgFib > 0) computed.put("fiber", Math.round(avgFib / days * 10.0) / 10.0);
            if (avgSod > 0) computed.put("sodium", Math.round(avgSod / days * 10.0) / 10.0);
        }
        if (plan.getTargetWaterMl() != null && plan.getTargetWaterMl() > 0) {
            computed.put("water", (double) Math.round(plan.getTargetWaterMl()));
        }

        // Everything else (vitamins & trace minerals without food-composition values) remains null / INSUFFICIENT_DATA
        for (NutrientDetailDto item : response.getNutrientBreakdown()) {
            if (item.getKey().equals("calories")) item.setPatientTarget(response.getCaloriesTarget());
            if (item.getKey().equals("protein")) item.setPatientTarget(response.getProteinGTarget());
            if (item.getKey().equals("carbs")) item.setPatientTarget(response.getCarbsGTarget());
            if (item.getKey().equals("fat")) item.setPatientTarget(response.getFatGTarget());
            if (item.getKey().equals("fiber")) item.setPatientTarget(response.getFiberGTarget());
            if (item.getKey().equals("water")) item.setPatientTarget(response.getWaterMlTarget());

            Double est = computed.get(item.getKey());
            if (est != null) {
                item.setEstimatedActual(est);
                item.setStatus(computeStatus(est, item.getPatientTarget(), item.isCeiling()));
            } else {
                item.setEstimatedActual(null);
                item.setStatus("INSUFFICIENT_DATA");
            }
        }
    }

    private String computeStatus(Double actual, Double target, boolean ceiling) {
        if (actual == null || target == null || target <= 0) return "INSUFFICIENT_DATA";
        double ratio = actual / target;
        if (ceiling) {
            return ratio > 1.15 ? "ELEVATED" : "OPTIMAL";
        }
        if (ratio < 0.80) return "LOW";
        if (ratio > 1.30) return "ELEVATED";
        return "OPTIMAL";
    }

    @Transactional
    public RequirementResponse save(Long dietitianUserId, RequirementRequest req) {
        repo.findFirstByPatientUserIdAndActiveTrue(req.getPatientUserId())
            .ifPresent(old -> { old.setActive(false); repo.save(old); });
        NutritionRequirement r = NutritionRequirement.builder()
            .patientUserId(req.getPatientUserId()).dietitianUserId(dietitianUserId)
            .caloriesTarget(req.getCaloriesTarget()).proteinGTarget(req.getProteinGTarget())
            .carbsGTarget(req.getCarbsGTarget()).fatGTarget(req.getFatGTarget())
            .fiberGTarget(req.getFiberGTarget()).waterMlTarget(req.getWaterMlTarget())
            .calculationMethod("Dietitian Clinician Override")
            .notes(req.getNotes()).build();
        return toResponse(repo.save(r));
    }

    public List<RequirementResponse> getForPatient(Long patientUserId) {
        return repo.findByPatientUserIdOrderByCreatedAtDesc(patientUserId)
            .stream().map(this::toResponse).collect(Collectors.toList());
    }

    private RequirementResponse toResponse(NutritionRequirement r) {
        RequirementResponse res = new RequirementResponse();
        res.setId(r.getId());
        res.setPatientUserId(r.getPatientUserId());
        res.setCaloriesTarget(r.getCaloriesTarget());
        res.setProteinGTarget(r.getProteinGTarget());
        res.setCarbsGTarget(r.getCarbsGTarget());
        res.setFatGTarget(r.getFatGTarget());
        res.setFiberGTarget(r.getFiberGTarget());
        res.setWaterMlTarget(r.getWaterMlTarget());
        res.setCalculationMethod(r.getCalculationMethod());
        res.setNotes(r.getNotes());
        res.setActive(r.isActive());
        return res;
    }
}
