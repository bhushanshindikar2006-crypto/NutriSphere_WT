package com.nutrisphere.nutrition.requirements;

import com.nutrisphere.common.enums.ActivityLevel;
import com.nutrisphere.common.enums.Gender;
import com.nutrisphere.medical.condition.PatientConditionRepository;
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
import com.nutrisphere.nutrition.food.FoodItem;
import com.nutrisphere.nutrition.food.FoodRepository;
import com.nutrisphere.nutrition.hydration.WaterLog;
import com.nutrisphere.nutrition.hydration.WaterLogRepository;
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

    @Autowired(required = false)
    private PatientConditionRepository patientConditionRepo;
    @Autowired(required = false)
    private WaterLogRepository waterLogRepo;
    @Autowired(required = false)
    private FoodRepository foodRepository;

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
        List<String> extraAssumptions = new ArrayList<>();
        List<String> extraGaps = new ArrayList<>();
        List<String> missingCritical = new ArrayList<>();

        double weight;
        if (profile != null && profile.getWeightKg() != null && profile.getWeightKg() > 20) {
            weight = profile.getWeightKg();
        } else {
            weight = 65.0;
            missingCritical.add("Weight (kg)");
            extraAssumptions.add("Missing profile weight: provisional calculation benchmark 65.0 kg shown until profile completion.");
            extraGaps.add("Measured body weight is not recorded in patient profile.");
        }

        double height;
        if (profile != null && profile.getHeightCm() != null && profile.getHeightCm() > 50) {
            height = profile.getHeightCm();
        } else {
            height = 165.0;
            missingCritical.add("Height (cm)");
            extraAssumptions.add("Missing profile height: provisional calculation benchmark 165.0 cm shown until profile completion.");
            extraGaps.add("Measured height is not recorded in patient profile.");
        }

        int age;
        if (profile != null && profile.getDateOfBirth() != null) {
            age = Math.max(1, Period.between(profile.getDateOfBirth(), LocalDate.now()).getYears());
        } else {
            age = 28;
            missingCritical.add("Date of Birth");
            extraAssumptions.add("Missing date of birth: provisional 28 years benchmark shown until profile completion.");
            extraGaps.add("Date of birth missing in patient profile.");
        }

        Gender gender;
        if (profile != null && profile.getGender() != null) {
            gender = profile.getGender();
        } else {
            gender = Gender.FEMALE;
            missingCritical.add("Gender");
            extraAssumptions.add("Missing biological sex: provisional baseline FEMALE benchmark shown until profile completion.");
        }

        ActivityLevel activity;
        if (profile != null && profile.getActivityLevel() != null) {
            activity = profile.getActivityLevel();
        } else {
            activity = ActivityLevel.MODERATELY_ACTIVE;
            missingCritical.add("Activity Level");
            extraAssumptions.add("Missing activity level: provisional MODERATELY_ACTIVE (1.55x) benchmark shown.");
        }

        String goal = (profile != null && profile.getHealthGoals() != null && !profile.getHealthGoals().isBlank())
            ? profile.getHealthGoals() : "MAINTENANCE";

        List<String> conditions = new ArrayList<>();
        if (profile != null) {
            if (profile.getDiagnosedConditions() != null && !profile.getDiagnosedConditions().isBlank()) {
                conditions.add(profile.getDiagnosedConditions());
            }
            if (profile.getDiabetesType() != null && !profile.getDiabetesType().isBlank()) {
                conditions.add("Diabetes (" + profile.getDiabetesType() + ")");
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
        if (patientConditionRepo != null) {
            for (var pc : patientConditionRepo.findByPatientUserIdAndActiveTrue(patientUserId)) {
                if (pc.getConditionName() != null && !pc.getConditionName().isBlank()) {
                    conditions.add(pc.getConditionName());
                } else if (pc.getNotes() != null && !pc.getNotes().isBlank()) {
                    conditions.add(pc.getNotes());
                }
            }
        }

        // Structured deficiency & abnormal-value detection across CONFIRMED stored lab values only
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
                        String lowerP = f.getParameterName() != null ? f.getParameterName().toLowerCase() : "";
                        if ("DEFICIENCY".equals(f.getSeverity()) || "LOW".equals(f.getSeverity())
                                || lowerP.contains("glucose") || lowerP.contains("hba1c")
                                || lowerP.contains("ldl") || lowerP.contains("cholesterol")
                                || lowerP.contains("creatinine") || lowerP.contains("egfr")) {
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

        if (!extraAssumptions.isEmpty()) {
            List<String> mergedAssumptions = new ArrayList<>(response.getClinicalAssumptions() != null ? response.getClinicalAssumptions() : List.of());
            mergedAssumptions.addAll(extraAssumptions);
            response.setClinicalAssumptions(mergedAssumptions);
        }
        if (!extraGaps.isEmpty()) {
            List<String> mergedGaps = new ArrayList<>(response.getDataGaps() != null ? response.getDataGaps() : List.of());
            mergedGaps.addAll(extraGaps);
            response.setDataGaps(mergedGaps);
        }
        if (!labAbnormalFlags.isEmpty()) {
            List<String> mergedFlags = new ArrayList<>(response.getAbnormalFlags() != null ? response.getAbnormalFlags() : List.of());
            for (String f : labAbnormalFlags) {
                if (!mergedFlags.contains(f)) mergedFlags.add(f);
            }
            response.setAbnormalFlags(mergedFlags);
        }

        response.setCriticalInputsComplete(missingCritical.isEmpty());
        response.setMissingCriticalInputs(missingCritical);

        repo.findFirstByPatientUserIdAndActiveTrue(patientUserId).ifPresent(saved -> {
            response.setId(saved.getId());
            if (saved.getCaloriesTarget() != null) response.setCaloriesTarget(saved.getCaloriesTarget());
            if (saved.getProteinGTarget() != null) response.setProteinGTarget(saved.getProteinGTarget());
            if (saved.getCarbsGTarget() != null) response.setCarbsGTarget(saved.getCarbsGTarget());
            if (saved.getFatGTarget() != null) response.setFatGTarget(saved.getFatGTarget());
            if (saved.getFiberGTarget() != null) response.setFiberGTarget(saved.getFiberGTarget());
            if (saved.getWaterMlTarget() != null) response.setWaterMlTarget(saved.getWaterMlTarget());
            if (saved.getNotes() != null && !saved.getNotes().isBlank()) {
                response.setNotes(saved.getNotes());
                response.setClinicianModifications(saved.getNotes());
                response.setAdjustedByClinician(true);
            }
            if (saved.getCalculationMethod() != null && !saved.getCalculationMethod().isBlank()) {
                response.setCalculationMethod(saved.getCalculationMethod());
            }
        });

        applyBreakdownTargets(response);
        populateActualsFromStoredPlan(patientUserId, response);
        return response;
    }

    private void applyBreakdownTargets(RequirementResponse response) {
        if (response.getNutrientBreakdown() == null) return;
        for (NutrientDetailDto item : response.getNutrientBreakdown()) {
            switch (item.getKey()) {
                case "calories" -> item.setPatientTarget(response.getCaloriesTarget());
                case "protein" -> item.setPatientTarget(response.getProteinGTarget());
                case "carbs" -> item.setPatientTarget(response.getCarbsGTarget());
                case "fat" -> item.setPatientTarget(response.getFatGTarget());
                case "fiber" -> item.setPatientTarget(response.getFiberGTarget());
                case "water" -> item.setPatientTarget(response.getWaterMlTarget());
                default -> {}
            }
        }
    }

    private void populateActualsFromStoredPlan(Long patientUserId, RequirementResponse response) {
        if (response.getNutrientBreakdown() == null) return;
        Map<String, Double> computed = new HashMap<>();

        // Compute genuine water intake from actual WaterLog history (last 14 days), never copying targetWaterMl
        if (waterLogRepo != null) {
            LocalDate today = LocalDate.now();
            List<WaterLog> wLogs = waterLogRepo.findByPatientUserIdAndLogDateBetweenOrderByLogDateAscLogTimeAsc(
                patientUserId, today.minusDays(13), today);
            if (wLogs != null && !wLogs.isEmpty()) {
                Map<LocalDate, Double> waterByDay = new HashMap<>();
                for (WaterLog wl : wLogs) {
                    if (wl.getLogDate() != null && wl.getAmountMl() != null && wl.getAmountMl() > 0) {
                        waterByDay.merge(wl.getLogDate(), wl.getAmountMl(), Double::sum);
                    }
                }
                if (!waterByDay.isEmpty()) {
                    double avgWater = waterByDay.values().stream().mapToDouble(Double::doubleValue).sum() / waterByDay.size();
                    computed.put("water", (double) Math.round(avgWater));
                }
            }
        }

        if (dietPlanRepo != null && dietPlanMealRepo != null && mealItemRepo != null) {
            DietPlan plan = dietPlanRepo.findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(patientUserId, DietPlanStatus.APPROVED)
                .orElse(null);
            if (plan != null) {
                List<DietPlanMeal> meals = dietPlanMealRepo.findByDietPlanIdOrderBySortOrder(plan.getId());
                if (meals != null && !meals.isEmpty()) {
                    List<Long> mealIds = meals.stream().map(DietPlanMeal::getId).toList();
                    List<MealItem> allItems = mealItemRepo.findByDietPlanMealIdIn(mealIds);
                    Map<Long, FoodItem> foodLookup = Collections.emptyMap();
                    if (foodRepository != null) {
                        Set<Long> foodIds = allItems.stream()
                            .map(MealItem::getFoodItemId)
                            .filter(Objects::nonNull)
                            .collect(Collectors.toSet());
                        if (!foodIds.isEmpty()) {
                            foodLookup = new HashMap<>();
                            for (FoodItem fi : foodRepository.findAllById(foodIds)) {
                                foodLookup.put(fi.getId(), fi);
                            }
                        }
                    }

                    Map<Long, List<MealItem>> itemsByMeal = allItems.stream()
                        .collect(Collectors.groupingBy(it -> it.getDietPlanMeal().getId()));

                    // [0:cal, 1:pro, 2:carb, 3:fat, 4:fib, 5:sod, 6:iron, 7:ca, 8:b12, 9:vitD, 10:zinc]
                    Map<String, double[]> dayTotals = new HashMap<>();
                    Map<String, boolean[]> dayHasMicro = new HashMap<>();
                    for (DietPlanMeal m : meals) {
                        List<MealItem> items = itemsByMeal.getOrDefault(m.getId(), List.of());
                        String dayKey = m.getPlanDate() != null ? m.getPlanDate().toString() : "PLAN_DAY";
                        double[] tot = dayTotals.computeIfAbsent(dayKey, k -> new double[11]);
                        boolean[] hasM = dayHasMicro.computeIfAbsent(dayKey, k -> new boolean[7]);
                        for (MealItem it : items) {
                            tot[0] += it.getCalories() != null ? it.getCalories() : 0.0;
                            tot[1] += it.getProteinG() != null ? it.getProteinG() : 0.0;
                            tot[2] += it.getCarbsG() != null ? it.getCarbsG() : 0.0;
                            tot[3] += it.getFatG() != null ? it.getFatG() : 0.0;
                            if (it.getFiberG() != null) { tot[4] += it.getFiberG(); hasM[0] = true; }
                            if (it.getSodiumMg() != null) { tot[5] += it.getSodiumMg(); hasM[1] = true; }

                            FoodItem fi = it.getFoodItemId() != null ? foodLookup.get(it.getFoodItemId()) : null;
                            if (fi != null && it.getQuantityG() != null && it.getQuantityG() >= 0) {
                                double factor = it.getQuantityG() / 100.0;
                                if (fi.getIronMg() != null) { tot[6] += fi.getIronMg() * factor; hasM[2] = true; }
                                if (fi.getCalciumMg() != null) { tot[7] += fi.getCalciumMg() * factor; hasM[3] = true; }
                                if (fi.getVitaminB12Mcg() != null) { tot[8] += fi.getVitaminB12Mcg() * factor; hasM[4] = true; }
                                if (fi.getVitaminDMcg() != null) { tot[9] += fi.getVitaminDMcg() * factor; hasM[5] = true; }
                                if (fi.getZincMg() != null) { tot[10] += fi.getZincMg() * factor; hasM[6] = true; }
                            }
                        }
                    }
                    if (!dayTotals.isEmpty()) {
                        int days = dayTotals.size();
                        double[] sums = new double[11];
                        boolean[] anyHas = new boolean[7];
                        for (String dk : dayTotals.keySet()) {
                            double[] d = dayTotals.get(dk);
                            boolean[] h = dayHasMicro.get(dk);
                            for (int i = 0; i < 11; i++) sums[i] += d[i];
                            for (int i = 0; i < 7; i++) if (h[i]) anyHas[i] = true;
                        }
                        computed.put("calories", round1(sums[0] / days));
                        computed.put("protein", round1(sums[1] / days));
                        computed.put("carbs", round1(sums[2] / days));
                        computed.put("fat", round1(sums[3] / days));
                        if (anyHas[0]) computed.put("fiber", round1(sums[4] / days));
                        if (anyHas[1]) computed.put("sodium", round1(sums[5] / days));
                        if (anyHas[2]) computed.put("iron", round1(sums[6] / days));
                        if (anyHas[3]) computed.put("calcium", round1(sums[7] / days));
                        if (anyHas[4]) computed.put("vitaminB12", round2(sums[8] / days));
                        if (anyHas[5]) computed.put("vitaminD", round2(sums[9] / days));
                        if (anyHas[6]) computed.put("zinc", round1(sums[10] / days));
                    }
                }
            }
        }

        // Everything else without food composition records remains null / INSUFFICIENT_DATA
        for (NutrientDetailDto item : response.getNutrientBreakdown()) {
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

    private static double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }

    private static double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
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
            .patientUserId(req.getPatientUserId())
            .dietitianUserId(dietitianUserId)
            .caloriesTarget(req.getCaloriesTarget())
            .proteinGTarget(req.getProteinGTarget())
            .carbsGTarget(req.getCarbsGTarget())
            .fatGTarget(req.getFatGTarget())
            .fiberGTarget(req.getFiberGTarget())
            .waterMlTarget(req.getWaterMlTarget())
            .bmr(req.getBmr())
            .tdee(req.getTdee())
            .referenceVersion(req.getReferenceVersion())
            .referenceRowId(req.getReferenceRowId())
            .assumptionsJson(req.getAssumptionsJson())
            .micronutrientsJson(req.getMicronutrientsJson())
            .calculationMethod(req.getCalculationMethod() != null && !req.getCalculationMethod().isBlank()
                ? req.getCalculationMethod() : "Dietitian Clinician Override")
            .notes(req.getNotes())
            .build();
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
        res.setBmr(r.getBmr());
        res.setTdee(r.getTdee());
        res.setProteinGTarget(r.getProteinGTarget());
        res.setCarbsGTarget(r.getCarbsGTarget());
        res.setFatGTarget(r.getFatGTarget());
        res.setFiberGTarget(r.getFiberGTarget());
        res.setWaterMlTarget(r.getWaterMlTarget());
        res.setReferenceVersion(r.getReferenceVersion());
        res.setReferenceRowId(r.getReferenceRowId());
        res.setCalculationMethod(r.getCalculationMethod());
        res.setNotes(r.getNotes());
        res.setActive(r.isActive());
        return res;
    }
}
