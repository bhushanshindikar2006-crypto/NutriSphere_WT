package com.nutrisphere.nutrition.dietplan;

import com.nutrisphere.integrations.ai.AIMealGenerationService.GeneratedDay;
import com.nutrisphere.integrations.ai.AIMealGenerationService.GeneratedIngredient;
import com.nutrisphere.integrations.ai.AIMealGenerationService.GeneratedItem;
import com.nutrisphere.integrations.ai.AIMealGenerationService.GeneratedMeal;
import com.nutrisphere.integrations.ai.AIMealGenerationService.PatientMealContext;
import com.nutrisphere.nutrition.safety.AllergenSafetyService;
import lombok.Builder;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.*;
import java.util.regex.Pattern;

/**
 * Post-generation clinical & safety validator applied to every generated day
 * regardless of whether the day originated from AI or the rule-based catalog.
 */
@Component
@RequiredArgsConstructor
public class PlanPostGenerationValidator {

    private static final Set<String> MAIN_MEAL_TYPES = Set.of("BREAKFAST", "LUNCH", "DINNER");

    private static final List<String> CKD_RESTRICTED_KEYWORDS = List.of(
        "palak", "spinach", "coconut water", "banana", "rajma", "chole", "tomato soup", "potato", "aloo"
    );

    private static final List<String> HYPERTENSION_RESTRICTED_KEYWORDS = List.of(
        "pickle", "achaar", "papad", "namkeen", "salted", "soy sauce", "chips", "instant noodle"
    );

    private static final List<String> DIABETES_RESTRICTED_KEYWORDS = List.of(
        "sugar", "jaggery", "gud", "honey", "maida", "white rice", "halwa", "kheer", "gulab jamun", "fruit juice", "mango", "sweetened"
    );

    private static final List<String> NON_VEGETARIAN_KEYWORDS = List.of(
        "chicken", "mutton", "lamb", "fish", "salmon", "pomfret", "tuna", "prawn", "shrimp", "crab", "meat", "egg", "omelette", "bhurji"
    );

    private static final List<String> DAIRY_KEYWORDS = List.of(
        "milk", "dahi", "curd", "paneer", "ghee", "butter", "chaas", "buttermilk", "raita", "cheese", "doodh", "whey"
    );

    private final AllergenSafetyService allergenSafetyService;
    private final RuleBasedMealPlanGenerator ruleBasedGenerator;
    private final PlanValidationProperties properties;

    @Data
    @Builder
    public static class DayValidationOutcome {
        private boolean valid;
        @Builder.Default
        private List<String> violations = new ArrayList<>();
        @Builder.Default
        private List<String> warnings = new ArrayList<>();
        private double actualCalories;
        private double actualProteinG;
        private double actualCarbsG;
        private double actualFatG;
        private double actualFiberG;
        private double actualSodiumMg;
        private Set<String> mainDishNamesLower;
    }

    public DayValidationOutcome validateDay(
            GeneratedDay day,
            PatientMealContext context,
            Set<String> recentMainDishesLower,
            AllergenSafetyService.AllergyParseResult allergyParse) {

        List<String> violations = new ArrayList<>();
        List<String> warnings = new ArrayList<>();
        Set<String> dayMainDishes = new LinkedHashSet<>();

        if (allergyParse != null && allergyParse.hasUnparseable()) {
            warnings.add("Unrecognized allergy tokens require dietitian verification: "
                + String.join(", ", allergyParse.getUnparseableTokens()));
        }

        if (day == null || day.getMeals() == null || day.getMeals().isEmpty()) {
            violations.add("EMPTY_DAY: No meals present for date");
            return DayValidationOutcome.builder()
                .valid(false)
                .violations(violations)
                .warnings(warnings)
                .mainDishNamesLower(dayMainDishes)
                .build();
        }

        Set<String> patientAllergenIds = allergyParse != null ? allergyParse.getAllergenIds() : Collections.emptySet();
        String dietPref = context.getDietaryPreference() != null
            ? context.getDietaryPreference().trim().toUpperCase(Locale.ROOT)
            : "VEGETARIAN";

        ConditionFlags conditions = detectConditions(context);

        double totalCal = 0;
        double totalProt = 0;
        double totalCarbs = 0;
        double totalFat = 0;
        double totalFiber = 0;
        double totalSodium = 0;
        int totalItems = 0;
        int unverifiedItems = 0;

        for (GeneratedMeal meal : day.getMeals()) {
            String mealName = meal.getMealName() != null ? meal.getMealName().trim() : "";
            String normalizedMeal = mealName.toLowerCase(Locale.ROOT);
            StringBuilder mealFullText = new StringBuilder(mealName);
            if (meal.getCookingInstructions() != null) {
                mealFullText.append(" ").append(meal.getCookingInstructions());
            }

            if (meal.getItems() != null) {
                for (GeneratedItem item : meal.getItems()) {
                    totalItems++;
                    String fName = item.getFoodName() != null ? item.getFoodName() : "";
                    mealFullText.append(" ").append(fName);
                    if (item.getNotes() != null) mealFullText.append(" ").append(item.getNotes());
                    if (item.getIngredients() != null) {
                        for (GeneratedIngredient ing : item.getIngredients()) {
                            if (ing.getName() != null) mealFullText.append(" ").append(ing.getName());
                        }
                    }

                    double[] macros = ruleBasedGenerator.resolveCatalogOrDbMacros(fName, item.getQuantityG());
                    if (macros != null) {
                        totalCal += macros[0];
                        totalProt += macros[1];
                        totalCarbs += macros[2];
                        totalFat += macros[3];
                        totalFiber += macros[4];
                        totalSodium += macros[5];
                    } else {
                        unverifiedItems++;
                        warnings.add("UNVERIFIED_COMPOSITION: '" + fName + "' could not be matched to verified food data");
                    }
                }
            }

            String combinedLower = mealFullText.toString().toLowerCase(Locale.ROOT);

            // 1. Hard-block allergens via AllergenSafetyService
            if (!patientAllergenIds.isEmpty() && !allergenSafetyService.isDishSafe(mealName, combinedLower, patientAllergenIds)) {
                Set<String> found = new LinkedHashSet<>(allergenSafetyService.identifyDishAllergens(mealName, combinedLower));
                found.retainAll(patientAllergenIds);
                violations.add("ALLERGEN_CONFLICT: '" + mealName + "' contains patient allergen(s) " + found);
            }

            // 2. Dietary preference enforcement
            if (("VEGETARIAN".equals(dietPref) || "JAIN".equals(dietPref) || "VEGAN".equals(dietPref))
                    && containsAnyKeyword(combinedLower, NON_VEGETARIAN_KEYWORDS)) {
                violations.add("DIETARY_PREFERENCE_CONFLICT: '" + mealName + "' violates " + dietPref + " preference");
            }
            if ("VEGAN".equals(dietPref) && containsAnyKeyword(combinedLower, DAIRY_KEYWORDS)) {
                violations.add("DIETARY_PREFERENCE_CONFLICT: '" + mealName + "' contains dairy violating VEGAN preference");
            }

            // 3. No repeated main dish within configurable window (and no Lunch == Dinner same day)
            if (meal.getMealType() != null && MAIN_MEAL_TYPES.contains(meal.getMealType().toUpperCase(Locale.ROOT)) && !normalizedMeal.isEmpty()) {
                if (recentMainDishesLower != null && recentMainDishesLower.contains(normalizedMeal)) {
                    violations.add("REPEATED_DISH: '" + mealName + "' repeated within " + properties.getNoRepeatWindowDays() + "-day window");
                }
                if (!dayMainDishes.add(normalizedMeal)) {
                    violations.add("REPEATED_DISH_SAME_DAY: '" + mealName + "' appears multiple times on same day");
                }
            }

            // 4. Condition-specific keyword checks
            if (conditions.ckd && containsAnyKeyword(combinedLower, CKD_RESTRICTED_KEYWORDS)) {
                violations.add("CKD_RULE_VIOLATION: '" + mealName + "' contains renal-restricted high-potassium/phosphorus ingredient");
            }
            if (conditions.hypertension && containsAnyKeyword(combinedLower, HYPERTENSION_RESTRICTED_KEYWORDS)) {
                violations.add("HYPERTENSION_RULE_VIOLATION: '" + mealName + "' contains high-sodium restricted food");
            }
            if (conditions.diabetes && containsAnyKeyword(combinedLower, DIABETES_RESTRICTED_KEYWORDS)) {
                violations.add("DIABETES_RULE_VIOLATION: '" + mealName + "' contains high-GI or added-sugar ingredient");
            }
        }

        if (totalItems > 0 && unverifiedItems == totalItems) {
            violations.add("UNVERIFIED_COMPOSITION_DAY: None of the dishes matched verified ICMR-NIN composition data");
        }

        // 5. Calorie & Macro Tolerance checks
        double targetCal = context.getTargetCalories() > 0 ? context.getTargetCalories() : 1800.0;
        double targetProt = context.getTargetProteinG() > 0 ? context.getTargetProteinG() : 60.0;
        double targetCarbs = context.getTargetCarbsG() > 0 ? context.getTargetCarbsG() : 220.0;
        double targetFat = context.getTargetFatG() > 0 ? context.getTargetFatG() : 50.0;
        double targetFiber = context.getTargetFiberG() > 0 ? context.getTargetFiberG() : 28.0;

        if (!withinTolerance(totalCal, targetCal, properties.getCalorieTolerancePct())) {
            violations.add(String.format("CALORIE_OUT_OF_TOLERANCE: %.0f kcal vs target %.0f kcal (±%.0f%%)",
                totalCal, targetCal, properties.getCalorieTolerancePct() * 100));
        }
        if (!withinTolerance(totalProt, targetProt, properties.getProteinTolerancePct())) {
            violations.add(String.format("PROTEIN_OUT_OF_TOLERANCE: %.1fg vs target %.1fg (±%.0f%%)",
                totalProt, targetProt, properties.getProteinTolerancePct() * 100));
        }
        if (!withinTolerance(totalCarbs, targetCarbs, properties.getCarbsTolerancePct())) {
            violations.add(String.format("CARBS_OUT_OF_TOLERANCE: %.1fg vs target %.1fg (±%.0f%%)",
                totalCarbs, targetCarbs, properties.getCarbsTolerancePct() * 100));
        }
        if (!withinTolerance(totalFat, targetFat, properties.getFatTolerancePct())) {
            violations.add(String.format("FAT_OUT_OF_TOLERANCE: %.1fg vs target %.1fg (±%.0f%%)",
                totalFat, targetFat, properties.getFatTolerancePct() * 100));
        }

        // 6. Condition-specific daily nutrient thresholds
        if (conditions.ckd) {
            if (totalSodium > properties.getCkdMaxSodiumMg()) {
                violations.add(String.format("CKD_SODIUM_EXCEEDED: %.0f mg > limit %.0f mg",
                    totalSodium, properties.getCkdMaxSodiumMg()));
            }
            double ckdMaxProt = targetProt * properties.getCkdMaxProteinFactorOverTarget();
            if (totalProt > ckdMaxProt) {
                violations.add(String.format("CKD_PROTEIN_EXCEEDED: %.1fg > renal limit %.1fg",
                    totalProt, ckdMaxProt));
            }
        }
        if (conditions.hypertension && totalSodium > properties.getHypertensionMaxSodiumMg()) {
            violations.add(String.format("HYPERTENSION_SODIUM_EXCEEDED: %.0f mg > limit %.0f mg",
                totalSodium, properties.getHypertensionMaxSodiumMg()));
        }
        if (conditions.diabetes) {
            double minFiber = Math.min(properties.getDiabetesMinFiberG(), targetFiber * 0.70);
            if (totalFiber < minFiber) {
                violations.add(String.format("DIABETES_LOW_FIBER: %.1fg < minimum %.1fg", totalFiber, minFiber));
            }
            double maxCarbs = targetCarbs * properties.getDiabetesMaxCarbFactorOverTarget();
            if (totalCarbs > maxCarbs) {
                violations.add(String.format("DIABETES_CARBS_EXCEEDED: %.1fg > ceiling %.1fg", totalCarbs, maxCarbs));
            }
        }

        return DayValidationOutcome.builder()
            .valid(violations.isEmpty())
            .violations(violations)
            .warnings(warnings)
            .actualCalories(round1(totalCal))
            .actualProteinG(round1(totalProt))
            .actualCarbsG(round1(totalCarbs))
            .actualFatG(round1(totalFat))
            .actualFiberG(round1(totalFiber))
            .actualSodiumMg(round1(totalSodium))
            .mainDishNamesLower(dayMainDishes)
            .build();
    }

    public List<String> detectConditionNames(PatientMealContext ctx) {
        ConditionFlags flags = detectConditions(ctx);
        List<String> list = new ArrayList<>();
        if (flags.ckd) list.add("CKD");
        if (flags.hypertension) list.add("HYPERTENSION");
        if (flags.diabetes) list.add("DIABETES");
        return list;
    }

    private boolean withinTolerance(double actual, double target, double tolPct) {
        if (target <= 0) return true;
        return Math.abs(actual - target) <= (target * tolPct);
    }

    private boolean containsAnyKeyword(String text, List<String> keywords) {
        for (String kw : keywords) {
            if (Pattern.compile("\\b" + Pattern.quote(kw) + "\\b").matcher(text).find()) {
                return true;
            }
        }
        return false;
    }

    private record ConditionFlags(boolean ckd, boolean hypertension, boolean diabetes) {}

    private ConditionFlags detectConditions(PatientMealContext ctx) {
        String hc = ctx.getHealthConditions() != null ? String.join(" ", ctx.getHealthConditions()) : "";
        String ld = ctx.getLabDeficiencies() != null ? String.join(" ", ctx.getLabDeficiencies()) : "";
        String combined = (hc + " " + ld).toLowerCase(Locale.ROOT);
        boolean ckd = combined.contains("ckd") || combined.contains("kidney") || combined.contains("renal") || combined.contains("nephro");
        boolean htn = combined.contains("hypertension") || combined.contains("high bp") || combined.contains("blood pressure");
        boolean dm = combined.contains("diabetes") || combined.contains("diabetic") || combined.contains("glycemic") || combined.contains("hba1c") || combined.contains("glucose");
        return new ConditionFlags(ckd, htn, dm);
    }

    private static double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }
}
