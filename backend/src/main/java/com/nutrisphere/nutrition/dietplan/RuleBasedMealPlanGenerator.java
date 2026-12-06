package com.nutrisphere.nutrition.dietplan;

import com.nutrisphere.integrations.ai.AIMealGenerationService.GeneratedDay;
import com.nutrisphere.integrations.ai.AIMealGenerationService.GeneratedIngredient;
import com.nutrisphere.integrations.ai.AIMealGenerationService.GeneratedItem;
import com.nutrisphere.integrations.ai.AIMealGenerationService.GeneratedMeal;
import com.nutrisphere.integrations.ai.AIMealGenerationService.GeneratedPlanPayload;
import com.nutrisphere.integrations.ai.AIMealGenerationService.PatientMealContext;
import com.nutrisphere.nutrition.food.FoodCompositionService;
import com.nutrisphere.nutrition.safety.AllergenSafetyService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.*;

/**
 * Deterministic, clinically safe Indian therapeutic meal catalog generator.
 * Used both when rule-based generation is requested directly and as a reliable
 * fallback whenever AI generation is disabled, unconfigured, fails, or produces
 * days that fail post-generation validation after max retries.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class RuleBasedMealPlanGenerator {

    private final AllergenSafetyService allergenSafetyService;
    private final FoodCompositionService foodCompositionService;

    private record CatalogItem(
        String foodName,
        double baseQuantityG,
        String servingLabel,
        double calPer100g,
        double protPer100g,
        double carbsPer100g,
        double fatPer100g,
        double fiberPer100g,
        double sodiumMgPer100g,
        List<GeneratedIngredient> ingredients
    ) {}

    private record CatalogMeal(
        String mealType,
        String mealName,
        String scheduledTime,
        String regionalTheme,
        String cookingInstructions,
        Set<String> allowedDiets, // VEGETARIAN, VEGAN, EGGETARIAN, NON_VEGETARIAN, JAIN, PESCATARIAN
        boolean ckdSafe,
        boolean diabetesSafe,
        boolean hypertensionSafe,
        List<CatalogItem> items
    ) {}

    private static final Set<String> ALL_DIETS = Set.of("VEGETARIAN", "VEGAN", "EGGETARIAN", "NON_VEGETARIAN", "JAIN", "PESCATARIAN");
    private static final Set<String> LACTO_VEG_PLUS = Set.of("VEGETARIAN", "EGGETARIAN", "NON_VEGETARIAN", "JAIN", "PESCATARIAN");
    private static final Set<String> EGG_PLUS = Set.of("EGGETARIAN", "NON_VEGETARIAN");
    private static final Set<String> NON_VEG_ONLY = Set.of("NON_VEGETARIAN");

    private static final List<CatalogMeal> CATALOG = buildCatalog();

    public GeneratedPlanPayload generatePlan(PatientMealContext context, int noRepeatWindowDays) {
        List<LocalDate> dates = context.getTargetDates() != null ? context.getTargetDates() : List.of(LocalDate.now());
        Deque<List<String>> recentDishesWindow = new ArrayDeque<>();

        if (context.getRecentMealNamesHistory() != null && !context.getRecentMealNamesHistory().isEmpty()) {
            recentDishesWindow.addLast(new ArrayList<>(context.getRecentMealNamesHistory()));
        }

        List<GeneratedDay> days = new ArrayList<>();
        for (int i = 0; i < dates.size(); i++) {
            LocalDate date = dates.get(i);
            Set<String> recentNames = flattenWindow(recentDishesWindow);
            GeneratedDay day = generateDayForDate(context, date, i, recentNames);
            days.add(day);

            List<String> todayMainDishes = day.getMeals().stream()
                .map(GeneratedMeal::getMealName)
                .filter(Objects::nonNull)
                .map(s -> s.toLowerCase(Locale.ROOT))
                .toList();
            recentDishesWindow.addLast(todayMainDishes);
            while (recentDishesWindow.size() > Math.max(1, noRepeatWindowDays)) {
                recentDishesWindow.removeFirst();
            }
        }

        String rationale = "Rule-based therapeutic Indian meal plan generated from ICMR-NIN catalog ("
            + days.size() + " days) adhering to patient dietary preference, allergies, and clinical conditions.";
        return new GeneratedPlanPayload(rationale, days);
    }

    public GeneratedDay generateDayForDate(PatientMealContext context, LocalDate date, int dayIndex, Set<String> avoidDishNamesLower) {
        Set<String> patientAllergens = new LinkedHashSet<>();
        if (context.getAllergies() != null) {
            for (String a : context.getAllergies()) {
                if (a != null && !a.isBlank()) {
                    patientAllergens.add(a.toUpperCase(Locale.ROOT));
                }
            }
        }

        String dietPref = normalizeDietPref(context.getDietaryPreference());
        ConditionFlags flags = detectConditions(context);
        Set<String> avoid = avoidDishNamesLower != null ? avoidDishNamesLower : Collections.emptySet();

        List<String> mealOrder = List.of(
            "EARLY_MORNING", "BREAKFAST", "MID_MORNING", "LUNCH", "EVENING_SNACK", "DINNER", "BEDTIME"
        );

        List<CatalogMeal> selectedCatalogMeals = new ArrayList<>();
        for (String slot : mealOrder) {
            CatalogMeal chosen = selectMealForSlot(slot, dietPref, patientAllergens, flags, avoid, dayIndex);
            if (chosen != null) {
                selectedCatalogMeals.add(chosen);
            }
        }

        // Calculate base nutritional totals for scaling
        double baseCalories = 0;
        double baseProtein = 0;
        for (CatalogMeal cm : selectedCatalogMeals) {
            for (CatalogItem ci : cm.items()) {
                double[] macros = resolveBaseItemMacros(ci, ci.baseQuantityG());
                baseCalories += macros[0];
                baseProtein += macros[1];
            }
        }

        double targetCalories = context.getTargetCalories() > 0 ? context.getTargetCalories() : 1800.0;
        double targetProtein = context.getTargetProteinG() > 0 ? context.getTargetProteinG() : 60.0;
        double targetCarbs = context.getTargetCarbsG() > 0 ? context.getTargetCarbsG() : 220.0;
        double targetFat = context.getTargetFatG() > 0 ? context.getTargetFatG() : 50.0;
        double scale = baseCalories > 50 ? (targetCalories / baseCalories) : 1.0;

        // Keep portion sizes realistic
        scale = Math.max(0.60, Math.min(1.85, scale));

        List<GeneratedMeal> meals = new ArrayList<>();
        String theme = "ICMR-NIN Therapeutic Catalog";
        for (CatalogMeal cm : selectedCatalogMeals) {
            if ("LUNCH".equals(cm.mealType())) {
                theme = cm.regionalTheme();
            }
            List<GeneratedItem> items = new ArrayList<>();
            for (CatalogItem ci : cm.items()) {
                double scaledQty = scaleItemQuantity(cm.mealType(), ci.baseQuantityG(), scale);
                double factor = ci.baseQuantityG() > 0 ? (scaledQty / ci.baseQuantityG()) : 1.0;
                items.add(new GeneratedItem(
                    ci.foodName(),
                    scaledQty,
                    Math.round(scaledQty) + "g (" + ci.servingLabel() + ")",
                    "ICMR-NIN Rule-Based Catalog",
                    scaleIngredients(ci.ingredients(), factor)
                ));
            }
            meals.add(new GeneratedMeal(
                cm.mealType(),
                cm.mealName(),
                cm.scheduledTime(),
                cm.cookingInstructions(),
                items
            ));
        }

        GeneratedDay day = new GeneratedDay(date.toString(), theme, meals);
        balanceDayMacros(day, targetCalories, targetProtein, targetCarbs, targetFat, flags, patientAllergens);
        return day;
    }

    /**
     * Adjusts cooking lipid, protein portions, and staple grain quantities so the day's
     * calories and macronutrients land squarely within clinical tolerance, even under CKD
     * protein limits or low-fat Indian meal combinations.
     */
    private void balanceDayMacros(
            GeneratedDay day,
            double targetCal,
            double targetProt,
            double targetCarbs,
            double targetFat,
            ConditionFlags flags,
            Set<String> patientAllergens) {

        for (int pass = 0; pass < 2; pass++) {
            double[] totals = sumDayMacros(day);

            // 1. Protein tuning (enforce CKD ceiling strictly, and general ±20% band)
            double maxProtFactor = flags.ckd ? 1.05 : 1.18;
            if (totals[1] > targetProt * maxProtFactor) {
                double ratio = Math.max(0.40, (targetProt * (flags.ckd ? 0.96 : 1.05)) / totals[1]);
                for (GeneratedMeal meal : day.getMeals()) {
                    if (meal.getItems() == null) continue;
                    for (GeneratedItem item : meal.getItems()) {
                        double[] m = resolveCatalogOrDbMacros(item.getFoodName(), 100.0);
                        if (m != null && m[1] >= 5.0) { // protein-bearing item
                            double newQty = Math.max(25.0, Math.round((item.getQuantityG() * ratio) / 5.0) * 5.0);
                            resizeItemWithIngredients(item, newQty, Math.round(newQty) + "g");
                        }
                    }
                }
                totals = sumDayMacros(day);
            } else if (!flags.ckd && totals[1] < targetProt * 0.85) {
                double neededProt = (targetProt * 0.95) - totals[1];
                double boostG = Math.min(150.0, Math.max(35.0, Math.round((neededProt / 0.10) / 10.0) * 10.0));
                GeneratedMeal lunch = day.getMeals().stream()
                    .filter(m -> "LUNCH".equals(m.getMealType()))
                    .findFirst().orElse(day.getMeals().get(0));
                String boostFood = "Sprouted Moong & Kala Chana Chaat (with Lemon & Onion)";
                if (!allergenSafetyService.isDishSafe(boostFood, boostFood, patientAllergens)) {
                    boostFood = "Dal Tadka (Yellow Moong & Toor Dal with Cumin & Garlic)";
                }
                lunch.getItems().add(new GeneratedItem(
                    boostFood,
                    boostG,
                    Math.round(boostG) + "g (protein balance)",
                    "ICMR-NIN Rule-Based Catalog",
                    List.of(ing("Moong sprouts", Math.round(boostG) + "g"))
                ));
                totals = sumDayMacros(day);
            }

            // 2. Fat tuning (bring fat into [0.85*targetFat, 1.15*targetFat])
            if (totals[3] < targetFat * 0.85) {
                double neededFatG = Math.min(30.0, (targetFat * 0.96) - totals[3]);
                double addOilG = Math.max(5.0, Math.round(neededFatG / 5.0) * 5.0);
                GeneratedMeal lunch = day.getMeals().stream()
                    .filter(m -> "LUNCH".equals(m.getMealType()))
                    .findFirst().orElse(day.getMeals().get(0));
                GeneratedItem existingOil = lunch.getItems().stream()
                    .filter(it -> it.getFoodName() != null && it.getFoodName().toLowerCase(Locale.ROOT).contains("oil"))
                    .findFirst().orElse(null);
                if (existingOil != null) {
                    double updated = Math.min(30.0, existingOil.getQuantityG() + addOilG);
                    resizeItemWithIngredients(existingOil, updated, Math.round(updated) + "g (cooking oil)");
                } else {
                    lunch.getItems().add(new GeneratedItem(
                        "Cold-Pressed Sunflower Tadka Oil",
                        addOilG,
                        Math.round(addOilG) + "g (cooking tadka)",
                        "ICMR-NIN Rule-Based Catalog",
                        List.of(ing("Cold-pressed sunflower oil", Math.round(addOilG) + "ml"))
                    ));
                }
                totals = sumDayMacros(day);
            } else if (totals[3] > targetFat * 1.15) {
                double ratio = (targetFat * 1.00) / totals[3];
                for (GeneratedMeal meal : day.getMeals()) {
                    if (meal.getItems() == null) continue;
                    for (GeneratedItem item : meal.getItems()) {
                        double[] m = resolveCatalogOrDbMacros(item.getFoodName(), 100.0);
                        if (m != null && m[3] >= 10.0) { // high-fat item (oil/nuts/seeds/paneer/egg)
                            double newQty = Math.max(5.0, Math.round((item.getQuantityG() * ratio) / 5.0) * 5.0);
                            resizeItemWithIngredients(item, newQty, Math.round(newQty) + "g");
                        }
                    }
                }
                totals = sumDayMacros(day);
            }

            // 3. Carbohydrate / calorie tuning
            double maxCarbFactor = flags.diabetes ? 1.08 : 1.15;
            if (Math.abs(totals[0] - targetCal) > targetCal * 0.05
                    || totals[2] < targetCarbs * 0.85
                    || totals[2] > targetCarbs * maxCarbFactor) {
                double calDiff = targetCal - totals[0];
                if (flags.diabetes && totals[2] > targetCarbs * maxCarbFactor) {
                    // Trim carbs back inside diabetes ceiling
                    calDiff = Math.min(calDiff, (targetCarbs * 1.02 - totals[2]) * 4.0);
                }
                List<GeneratedItem> carbStaples = new ArrayList<>();
                for (GeneratedMeal meal : day.getMeals()) {
                    if (meal.getItems() == null) continue;
                    for (GeneratedItem item : meal.getItems()) {
                        String n = item.getFoodName() != null ? item.getFoodName().toLowerCase(Locale.ROOT) : "";
                        boolean isLowProtStaple = n.contains("rice") || n.contains("poha") || n.contains("idli") || n.contains("upma");
                        boolean isGrainStaple = isLowProtStaple || n.contains("phulka") || n.contains("bhakri")
                            || n.contains("roti") || n.contains("khichdi") || n.contains("thepla");
                        if (flags.ckd ? isLowProtStaple : (isGrainStaple || n.contains("chilla"))) {
                            carbStaples.add(item);
                        }
                    }
                }
                if (carbStaples.isEmpty() && flags.ckd && calDiff > 60) {
                    GeneratedMeal dinner = day.getMeals().stream()
                        .filter(m -> "DINNER".equals(m.getMealType()))
                        .findFirst().orElse(day.getMeals().get(0));
                    double riceG = Math.min(220.0, Math.max(60.0, Math.round((calDiff / 1.12) / 10.0) * 10.0));
                    dinner.getItems().add(new GeneratedItem(
                        "Brown Basmati Rice (Cooked)",
                        riceG,
                        Math.round(riceG) + "g (renal energy balance)",
                        "ICMR-NIN Rule-Based Catalog",
                        List.of(ing("Brown basmati rice", Math.round(riceG * 0.35) + "g"))
                    ));
                } else if (!carbStaples.isEmpty()) {
                    double stapleCal = 0;
                    for (GeneratedItem st : carbStaples) {
                        double[] m = resolveCatalogOrDbMacros(st.getFoodName(), st.getQuantityG());
                        if (m != null) stapleCal += m[0];
                    }
                    if (stapleCal > 50) {
                        double desiredStapleCal = Math.max(stapleCal * 0.40, stapleCal + calDiff);
                        double ratio = Math.max(0.45, Math.min(2.2, desiredStapleCal / stapleCal));
                        for (GeneratedItem st : carbStaples) {
                            double newQty = Math.max(25.0, Math.round((st.getQuantityG() * ratio) / 5.0) * 5.0);
                            resizeItemWithIngredients(st, newQty, Math.round(newQty) + "g");
                        }
                    }
                }
            }
        }

        // Final protein & fat safety pass (after any carb staple scaling)
        double[] finalTotals = sumDayMacros(day);
        double maxProtAllowed = flags.ckd ? (targetProt * 1.05) : (targetProt * 1.20);
        if (finalTotals[1] > maxProtAllowed) {
            double ratio = (targetProt * (flags.ckd ? 0.96 : 1.05)) / finalTotals[1];
            for (GeneratedMeal meal : day.getMeals()) {
                if (meal.getItems() == null) continue;
                for (GeneratedItem item : meal.getItems()) {
                    double[] m = resolveCatalogOrDbMacros(item.getFoodName(), 100.0);
                    if (m != null && m[1] >= 4.5) {
                        double newQty = Math.max(15.0, Math.round((item.getQuantityG() * ratio) / 5.0) * 5.0);
                        resizeItemWithIngredients(item, newQty, Math.round(newQty) + "g");
                    }
                }
            }
        }
        finalTotals = sumDayMacros(day);
        if (finalTotals[0] < targetCal * 0.88) {
            // Top up calories safely using low-protein rice/oil without exceeding protein or fat limits
            double calGap = (targetCal * 0.96) - finalTotals[0];
            if (finalTotals[3] < targetFat * 1.05 && calGap > 40) {
                double oilAdd = Math.min(15.0, Math.round((calGap * 0.35 / 8.84) / 5.0) * 5.0);
                if (oilAdd >= 5.0) {
                    GeneratedMeal lunch = day.getMeals().stream()
                        .filter(m -> "LUNCH".equals(m.getMealType()))
                        .findFirst().orElse(day.getMeals().get(0));
                    lunch.getItems().add(new GeneratedItem(
                        "Cold-Pressed Sunflower Tadka Oil",
                        oilAdd,
                        Math.round(oilAdd) + "g (energy balance)",
                        "ICMR-NIN Rule-Based Catalog",
                        List.of(ing("Cold-pressed sunflower oil", Math.round(oilAdd) + "ml"))
                    ));
                    calGap -= oilAdd * 8.84;
                }
            }
            if (calGap > 40) {
                double riceAdd = Math.min(200.0, Math.max(40.0, Math.round((calGap / 1.12) / 10.0) * 10.0));
                GeneratedMeal dinner = day.getMeals().stream()
                    .filter(m -> "DINNER".equals(m.getMealType()))
                    .findFirst().orElse(day.getMeals().get(0));
                dinner.getItems().add(new GeneratedItem(
                    "Brown Basmati Rice (Cooked)",
                    riceAdd,
                    Math.round(riceAdd) + "g (carb energy balance)",
                    "ICMR-NIN Rule-Based Catalog",
                    List.of(ing("Brown basmati rice", Math.round(riceAdd * 0.35) + "g"))
                ));
            }
        }
    }

    private double[] sumDayMacros(GeneratedDay day) {
        double cal = 0, prot = 0, carbs = 0, fat = 0, fib = 0, sod = 0;
        if (day.getMeals() != null) {
            for (GeneratedMeal meal : day.getMeals()) {
                if (meal.getItems() == null) continue;
                for (GeneratedItem item : meal.getItems()) {
                    double[] m = resolveCatalogOrDbMacros(item.getFoodName(), item.getQuantityG());
                    if (m != null) {
                        cal += m[0];
                        prot += m[1];
                        carbs += m[2];
                        fat += m[3];
                        fib += m[4];
                        sod += m[5];
                    }
                }
            }
        }
        return new double[] { cal, prot, carbs, fat, fib, sod };
    }

    /**
     * Resolves an item's nutritional profile using FoodCompositionService when matched,
     * or the verified internal ICMR-NIN catalog when FoodRepository is unseeded/unmatched.
     * Returns null (never fabricated calories/macros) when no verified composition source exists.
     */
    public double[] resolveCatalogOrDbMacros(String foodName, double quantityG) {
        double qty = quantityG > 0 ? quantityG : 100.0;
        if (foodCompositionService != null) {
            var resolved = foodCompositionService.resolveNutrients(foodName, qty);
            if (!resolved.isUnmatched() && resolved.getCalories() != null) {
                return new double[] {
                    resolved.getCalories(),
                    resolved.getProteinG() != null ? resolved.getProteinG() : 0.0,
                    resolved.getCarbsG() != null ? resolved.getCarbsG() : 0.0,
                    resolved.getFatG() != null ? resolved.getFatG() : 0.0,
                    resolved.getFiberG() != null ? resolved.getFiberG() : 0.0,
                    resolved.getSodiumMg() != null ? resolved.getSodiumMg() : 0.0
                };
            }
        }
        CatalogItem match = findCatalogItemByName(foodName);
        if (match != null) {
            return resolveBaseItemMacros(match, qty);
        }
        return null;
    }

    private double[] resolveBaseItemMacros(CatalogItem ci, double qtyG) {
        if (foodCompositionService != null) {
            var resolved = foodCompositionService.resolveNutrients(ci.foodName(), qtyG);
            if (!resolved.isUnmatched() && resolved.getCalories() != null) {
                return new double[] {
                    resolved.getCalories(),
                    resolved.getProteinG() != null ? resolved.getProteinG() : 0.0,
                    resolved.getCarbsG() != null ? resolved.getCarbsG() : 0.0,
                    resolved.getFatG() != null ? resolved.getFatG() : 0.0,
                    resolved.getFiberG() != null ? resolved.getFiberG() : 0.0,
                    resolved.getSodiumMg() != null ? resolved.getSodiumMg() : 0.0
                };
            }
        }
        double f = qtyG / 100.0;
        return new double[] {
            round1(ci.calPer100g() * f),
            round1(ci.protPer100g() * f),
            round1(ci.carbsPer100g() * f),
            round1(ci.fatPer100g() * f),
            round1(ci.fiberPer100g() * f),
            round1(ci.sodiumMgPer100g() * f)
        };
    }

    private CatalogItem findCatalogItemByName(String foodName) {
        if (foodName == null) return null;
        String lower = foodName.toLowerCase(Locale.ROOT).trim();
        for (CatalogMeal cm : CATALOG) {
            for (CatalogItem ci : cm.items()) {
                if (ci.foodName().equalsIgnoreCase(lower) || lower.contains(ci.foodName().toLowerCase(Locale.ROOT))) {
                    return ci;
                }
            }
        }
        return null;
    }

    private double scaleItemQuantity(String mealType, double baseQty, double scale) {
        // Keep herbal infusions / light drinks near standard serving size
        if ("EARLY_MORNING".equals(mealType) || "BEDTIME".equals(mealType)) {
            double mildScale = 0.85 + (scale - 1.0) * 0.25;
            mildScale = Math.max(0.8, Math.min(1.25, mildScale));
            return Math.round(baseQty * mildScale / 5.0) * 5.0;
        }
        double raw = baseQty * scale;
        return Math.max(20.0, Math.round(raw / 5.0) * 5.0);
    }

    private CatalogMeal selectMealForSlot(
            String slot,
            String dietPref,
            Set<String> patientAllergens,
            ConditionFlags flags,
            Set<String> avoidNamesLower,
            int dayIndex) {

        List<CatalogMeal> slotMeals = CATALOG.stream()
            .filter(m -> m.mealType().equals(slot))
            .filter(m -> m.allowedDiets().contains(dietPref))
            .filter(m -> !flags.ckd || m.ckdSafe())
            .filter(m -> !flags.diabetes || m.diabetesSafe())
            .filter(m -> !flags.hypertension || m.hypertensionSafe())
            .filter(m -> isCatalogMealAllergenSafe(m, patientAllergens))
            .toList();

        // Fallback preserving dietary preference + hypertension/CKD + allergen safety first
        if (slotMeals.isEmpty()) {
            slotMeals = CATALOG.stream()
                .filter(m -> m.mealType().equals(slot))
                .filter(m -> m.allowedDiets().contains(dietPref))
                .filter(m -> !flags.ckd || m.ckdSafe())
                .filter(m -> !flags.hypertension || m.hypertensionSafe())
                .filter(m -> isCatalogMealAllergenSafe(m, patientAllergens))
                .toList();
        }
        // Fallback preserving dietary preference + allergen safety (never drop vegan/veg/jain or allergens)
        if (slotMeals.isEmpty()) {
            slotMeals = CATALOG.stream()
                .filter(m -> m.mealType().equals(slot))
                .filter(m -> m.allowedDiets().contains(dietPref))
                .filter(m -> isCatalogMealAllergenSafe(m, patientAllergens))
                .toList();
        }
        // Last resort for omnivore/egg plans: allow universal plant-based allergen-safe dishes
        if (slotMeals.isEmpty()) {
            slotMeals = CATALOG.stream()
                .filter(m -> m.mealType().equals(slot))
                .filter(m -> m.allowedDiets().containsAll(ALL_DIETS))
                .filter(m -> isCatalogMealAllergenSafe(m, patientAllergens))
                .toList();
        }
        if (slotMeals.isEmpty()) {
            return null;
        }

        // Prefer dishes NOT in the recent no-repeat window
        List<CatalogMeal> fresh = slotMeals.stream()
            .filter(m -> !avoidNamesLower.contains(m.mealName().toLowerCase(Locale.ROOT)))
            .toList();

        List<CatalogMeal> pool = fresh.isEmpty() ? slotMeals : fresh;
        return pool.get(Math.floorMod(dayIndex, pool.size()));
    }

    private boolean isCatalogMealAllergenSafe(CatalogMeal meal, Set<String> patientAllergens) {
        if (patientAllergens == null || patientAllergens.isEmpty()) {
            return true;
        }
        StringBuilder text = new StringBuilder(meal.mealName()).append(" ").append(meal.cookingInstructions());
        for (CatalogItem item : meal.items()) {
            text.append(" ").append(item.foodName());
            if (item.ingredients() != null) {
                for (GeneratedIngredient ing : item.ingredients()) {
                    text.append(" ").append(ing.getName());
                }
            }
        }
        return allergenSafetyService.isDishSafe(meal.mealName(), text.toString(), patientAllergens);
    }

    private Set<String> flattenWindow(Deque<List<String>> window) {
        Set<String> set = new HashSet<>();
        for (List<String> list : window) {
            for (String s : list) {
                if (s != null) set.add(s.toLowerCase(Locale.ROOT));
            }
        }
        return set;
    }

    private String normalizeDietPref(String pref) {
        if (pref == null || pref.isBlank()) return "VEGETARIAN";
        String up = pref.trim().toUpperCase(Locale.ROOT);
        if (up.contains("VEGAN")) return "VEGAN";
        if (up.contains("JAIN")) return "JAIN";
        if (up.contains("EGG")) return "EGGETARIAN";
        if (up.contains("PESC")) return "PESCATARIAN";
        if (up.contains("NON")) return "NON_VEGETARIAN";
        return "VEGETARIAN";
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

    private static GeneratedIngredient ing(String name, String qty) {
        return new GeneratedIngredient(name, qty);
    }

    private void resizeItemWithIngredients(GeneratedItem item, double newQty, String servingDesc) {
        if (item == null) return;
        double oldQty = item.getQuantityG();
        if (oldQty > 0 && newQty > 0 && Math.abs(newQty - oldQty) > 0.01 && item.getIngredients() != null) {
            item.setIngredients(scaleIngredients(item.getIngredients(), newQty / oldQty));
        }
        item.setQuantityG(newQty);
        item.setServingDescription(servingDesc);
    }

    private List<GeneratedIngredient> scaleIngredients(List<GeneratedIngredient> raw, double factor) {
        if (raw == null || raw.isEmpty()) return Collections.emptyList();
        List<GeneratedIngredient> scaled = new ArrayList<>(raw.size());
        for (GeneratedIngredient g : raw) {
            if (g == null) continue;
            scaled.add(new GeneratedIngredient(g.getName(), scaleQtyString(g.getQuantity(), factor)));
        }
        return scaled;
    }

    private String scaleQtyString(String qty, double factor) {
        if (qty == null || qty.isBlank() || Math.abs(factor - 1.0) < 0.03) {
            return qty;
        }
        var m = java.util.regex.Pattern.compile("^(\\s*)([0-9]+(?:\\.[0-9]+)?)(.*)$").matcher(qty.trim());
        if (!m.matches()) {
            return qty;
        }
        try {
            double val = Double.parseDouble(m.group(2)) * factor;
            String numStr = val >= 10.0
                ? String.valueOf(Math.round(val))
                : String.valueOf(Math.round(val * 10.0) / 10.0).replaceAll("\\.0$", "");
            return numStr + m.group(3);
        } catch (NumberFormatException ignored) {
            return qty;
        }
    }

    private static List<CatalogMeal> buildCatalog() {
        List<CatalogMeal> list = new ArrayList<>();

        // ==================== EARLY MORNING ====================
        list.add(new CatalogMeal("EARLY_MORNING", "Warm Jeera & Methi Infused Water", "06:30 AM", "Ayurvedic Morning",
            "Soak 1 tsp fenugreek seeds and 1/2 tsp cumin seeds overnight; warm gently and strain.",
            ALL_DIETS, true, true, true,
            List.of(new CatalogItem("Warm Jeera Methi Herbal Infusion", 250, "1 glass", 8, 0.2, 1.5, 0.1, 0.4, 4,
                List.of(ing("Cumin seeds", "3g"), ing("Fenugreek seeds", "4g"), ing("Warm water", "250ml"))))));

        list.add(new CatalogMeal("EARLY_MORNING", "Soaked Almonds & Cinnamon Herbal Brew", "06:30 AM", "North Indian",
            "Peel 5 overnight-soaked almonds and pair with warm cinnamon-tulsi infusion.",
            ALL_DIETS, true, true, true,
            List.of(
                new CatalogItem("Soaked Almonds", 15, "6 almonds", 580, 21, 15, 50, 12, 2,
                    List.of(ing("Almonds", "15g"))),
                new CatalogItem("Cinnamon Tulsi Herbal Infusion", 200, "1 cup", 6, 0.1, 1.2, 0.0, 0.2, 3,
                    List.of(ing("Cinnamon stick", "2g"), ing("Tulsi leaves", "4g"), ing("Water", "200ml")))
            )));

        list.add(new CatalogMeal("EARLY_MORNING", "Tulsi, Ginger & Lemon Warm Water", "06:30 AM", "Pan-Indian",
            "Simmer fresh ginger and tulsi leaves for 5 minutes; add a squeeze of fresh lemon.",
            ALL_DIETS, true, true, true,
            List.of(new CatalogItem("Tulsi Ginger Lemon Infusion", 250, "1 glass", 10, 0.2, 2.0, 0.1, 0.2, 3,
                List.of(ing("Tulsi leaves", "5g"), ing("Fresh ginger", "5g"), ing("Lemon juice", "5ml"), ing("Water", "240ml"))))));

        list.add(new CatalogMeal("EARLY_MORNING", "Fennel (Saunf) & Cardamom Digestive Water", "06:30 AM", "Gujarati",
            "Steep lightly crushed fennel seeds and green cardamom in hot water for 5 minutes.",
            ALL_DIETS, true, true, true,
            List.of(new CatalogItem("Saunf Cardamom Infusion", 250, "1 glass", 8, 0.2, 1.6, 0.1, 0.3, 3,
                List.of(ing("Fennel seeds", "4g"), ing("Green cardamom", "1g"), ing("Water", "250ml"))))));

        // ==================== BREAKFAST ====================
        list.add(new CatalogMeal("BREAKFAST", "Moong Dal Chilla with Mint Chutney", "08:30 AM", "North Indian",
            "Grind soaked yellow moong dal with ginger and cumin; cook thin crepes on tawa with minimal oil.",
            ALL_DIETS, true, true, true,
            List.of(
                new CatalogItem("Moong Dal Chilla (Spiced Lentil Pancake)", 160, "2 chillas", 175, 12.0, 24.0, 4.0, 5.0, 120,
                    List.of(ing("Yellow moong dal", "70g"), ing("Ginger", "5g"), ing("Cumin seeds", "2g"), ing("Cold-pressed oil", "5ml"))),
                new CatalogItem("Fresh Mint Coriander Chutney", 30, "2 tbsp", 45, 2.0, 6.0, 1.5, 3.0, 35,
                    List.of(ing("Mint leaves", "15g"), ing("Coriander leaves", "15g"), ing("Lemon juice", "5ml")))
            )));

        list.add(new CatalogMeal("BREAKFAST", "Steamed Idli with Vegetable Sambhar", "08:30 AM", "South Indian",
            "Steam fermented idli batter; serve hot with drumstick and bottle gourd sambhar.",
            ALL_DIETS, true, true, true,
            List.of(
                new CatalogItem("Steamed Idli (Fermented Rice & Urad Dal)", 160, "4 idlis", 135, 4.0, 27.0, 0.4, 1.5, 75,
                    List.of(ing("Parboiled rice", "45g"), ing("Urad dal", "20g"))),
                new CatalogItem("Dal Tadka (Yellow Moong & Toor Dal with Cumin & Garlic)", 150, "1 bowl sambhar", 110, 6.5, 16.0, 2.8, 4.5, 130,
                    List.of(ing("Toor dal", "30g"), ing("Bottle gourd", "40g"), ing("Curry leaves", "2g"), ing("Tamarind pulp", "5g")))
            )));

        list.add(new CatalogMeal("BREAKFAST", "Vegetable Poha with Sprouts & Curry Leaves", "08:30 AM", "Maharashtrian",
            "Rinse thick poha; temper with curry leaves, green peas, carrots, and top with steamed sprouts.",
            ALL_DIETS, true, true, true,
            List.of(
                new CatalogItem("Vegetable Poha (Flattened Rice with Veggies)", 180, "1.5 bowls", 155, 4.0, 29.0, 3.2, 3.2, 105,
                    List.of(ing("Thick flattened rice (poha)", "60g"), ing("Green peas", "25g"), ing("Carrot", "25g"), ing("Curry leaves", "2g"), ing("Turmeric", "1g"))),
                new CatalogItem("Sprouted Moong & Kala Chana Chaat (with Lemon & Onion)", 80, "1 small bowl", 125, 8.5, 21.0, 1.2, 6.5, 55,
                    List.of(ing("Sprouted moong", "50g"), ing("Lemon juice", "5ml"), ing("Cucumber", "25g")))
            )));

        list.add(new CatalogMeal("BREAKFAST", "Besan Chilla with Grated Bottle Gourd", "08:30 AM", "North Indian",
            "Whisk Bengal gram flour with grated lauki, ajwain, and turmeric; pan-roast until golden.",
            ALL_DIETS, true, true, true,
            List.of(
                new CatalogItem("Besan Chilla (Gram Flour Pancake with Veggies)", 160, "2 chillas", 195, 11.5, 22.0, 6.5, 6.0, 130,
                    List.of(ing("Besan (gram flour)", "65g"), ing("Bottle gourd", "45g"), ing("Ajwain", "2g"), ing("Oil", "5ml")))
            )));

        list.add(new CatalogMeal("BREAKFAST", "Vegetable Upma with Roasted Flax & Peas", "08:30 AM", "South Indian",
            "Roast semolina lightly; cook with beans, carrot, peas, and top with roasted flaxseed.",
            LACTO_VEG_PLUS, true, true, true,
            List.of(
                new CatalogItem("Vegetable Upma (Semolina with Veggies & Curry Leaves)", 200, "1.5 bowls", 145, 3.8, 24.0, 3.5, 2.5, 120,
                    List.of(ing("Rava (semolina)", "60g"), ing("French beans", "25g"), ing("Carrot", "25g"), ing("Curry leaves", "2g"))),
                new CatalogItem("Fresh Set Dahi (Indian Probiotic Curd)", 100, "1 katori", 62, 3.8, 4.5, 3.2, 0.0, 40,
                    List.of(ing("Low-fat milk curd", "100g")))
            )));

        list.add(new CatalogMeal("BREAKFAST", "Methi Thepla with Fresh Probiotic Curd", "08:30 AM", "Gujarati",
            "Knead whole wheat flour with fresh fenugreek leaves and turmeric; roast lightly on tawa.",
            LACTO_VEG_PLUS, true, true, true,
            List.of(
                new CatalogItem("Methi Thepla (Spiced Fenugreek Whole Wheat Flatbread)", 120, "3 theplas", 245, 8.5, 42.0, 5.0, 6.0, 110,
                    List.of(ing("Whole wheat flour", "70g"), ing("Fenugreek leaves", "30g"), ing("Turmeric", "1g"), ing("Oil", "4ml"))),
                new CatalogItem("Fresh Set Dahi (Indian Probiotic Curd)", 120, "1 bowl", 62, 3.8, 4.5, 3.2, 0.0, 40,
                    List.of(ing("Fresh curd", "120g")))
            )));

        list.add(new CatalogMeal("BREAKFAST", "Desi Egg Bhurji with Multigrain Phulka", "08:30 AM", "North Indian",
            "Scramble farm eggs with finely chopped tomato, capsicum, and turmeric; serve with multigrain phulkas.",
            EGG_PLUS, true, true, true,
            List.of(
                new CatalogItem("Desi Egg Bhurji (Scrambled Eggs with Onion, Tomato & Chilies)", 140, "2 eggs portion", 165, 13.0, 3.5, 11.0, 1.0, 150,
                    List.of(ing("Whole eggs", "100g"), ing("Tomato", "25g"), ing("Capsicum", "15g"))),
                new CatalogItem("Multigrain Phulka (Whole Wheat, Jowar & Bajra)", 70, "2 phulkas", 240, 9.5, 46.0, 2.0, 7.5, 5,
                    List.of(ing("Multigrain atta", "50g"), ing("Water", "20ml")))
            )));

        list.add(new CatalogMeal("BREAKFAST", "Ragi Millet Dosa with Coconut-Coriander Chutney", "08:30 AM", "Millet-Based",
            "Prepare crisp finger millet crepes with cumin; serve with fresh coriander chutney.",
            ALL_DIETS, true, true, true,
            List.of(
                new CatalogItem("Ragi Millet Crepes", 150, "2 dosas", 165, 5.2, 30.0, 2.5, 5.5, 85,
                    List.of(ing("Ragi (finger millet) flour", "60g"), ing("Rice flour", "20g"), ing("Cumin seeds", "2g"))),
                new CatalogItem("Coriander & Roasted Chana Chutney", 40, "2 tbsp", 95, 4.0, 11.0, 3.5, 3.5, 45,
                    List.of(ing("Coriander leaves", "20g"), ing("Roasted chana dal", "15g"), ing("Green chili", "2g")))
            )));

        // ==================== MID MORNING ====================
        list.add(new CatalogMeal("MID_MORNING", "Fresh Seasonal Guava & Roasted Makhana", "11:00 AM", "Pan-Indian",
            "Slice fresh pink guava and pair with dry-roasted foxnuts tossed in turmeric.",
            ALL_DIETS, true, true, true,
            List.of(
                new CatalogItem("Fresh Pink Guava", 120, "1 medium fruit", 54, 1.4, 11.5, 0.5, 5.2, 2,
                    List.of(ing("Fresh guava", "120g"))),
                new CatalogItem("Roasted Desi Makhana (Foxnuts with Turmeric & Rock Salt)", 25, "1 small bowl", 350, 9.7, 76.0, 1.0, 14.5, 25,
                    List.of(ing("Foxnuts (makhana)", "24g"), ing("Turmeric", "1g")))
            )));

        list.add(new CatalogMeal("MID_MORNING", "Diced Papaya Bowl with Pumpkin Seeds", "11:00 AM", "Pan-Indian",
            "Serve ripe papaya cubes topped with raw pumpkin seeds for trace zinc.",
            ALL_DIETS, true, true, true,
            List.of(
                new CatalogItem("Ripe Papaya Cubes", 150, "1 bowl", 43, 0.5, 10.8, 0.3, 1.7, 8,
                    List.of(ing("Ripe papaya", "150g"))),
                new CatalogItem("Roasted Pumpkin Seeds", 15, "1 tbsp", 560, 29.0, 12.0, 45.0, 6.0, 15,
                    List.of(ing("Pumpkin seeds", "15g")))
            )));

        list.add(new CatalogMeal("MID_MORNING", "Crisp Apple Slices with Roasted Bhuna Chana", "11:00 AM", "North Indian",
            "Core and slice fresh apple; serve alongside roasted Bengal gram.",
            ALL_DIETS, true, true, true,
            List.of(
                new CatalogItem("Fresh Red Apple", 130, "1 medium apple", 52, 0.3, 13.8, 0.2, 2.4, 1,
                    List.of(ing("Fresh apple", "130g"))),
                new CatalogItem("Bhuna Chana (Roasted Whole Bengal Gram)", 25, "1 handful", 360, 19.0, 58.0, 5.5, 15.0, 35,
                    List.of(ing("Roasted Bengal gram", "25g")))
            )));

        list.add(new CatalogMeal("MID_MORNING", "Pomegranate Pearls & Spiced Chaas", "11:00 AM", "Gujarati",
            "Pair fresh pomegranate arils with light cumin-flavored probiotic buttermilk.",
            LACTO_VEG_PLUS, true, true, true,
            List.of(
                new CatalogItem("Fresh Pomegranate Arils", 100, "1 small bowl", 78, 1.7, 17.5, 1.0, 4.0, 3,
                    List.of(ing("Pomegranate", "100g"))),
                new CatalogItem("Spiced Tadka Chaas (Chilled Buttermilk with Jeera & Curry Leaves)", 200, "1 glass", 28, 1.8, 2.5, 1.0, 0.2, 75,
                    List.of(ing("Curd", "60g"), ing("Water", "140ml"), ing("Roasted cumin", "1g")))
            )));

        // ==================== LUNCH ====================
        list.add(new CatalogMeal("LUNCH", "Multigrain Phulka, Dal Tadka, Bhindi Masala & Kachumber", "01:30 PM", "North Indian",
            "Serve warm multigrain phulkas with yellow moong-toor dal, stir-fried okra, and fresh kachumber salad.",
            ALL_DIETS, true, true, true,
            List.of(
                new CatalogItem("Multigrain Phulka (Whole Wheat, Jowar & Bajra)", 70, "2 phulkas", 240, 9.5, 46.0, 2.0, 7.5, 5,
                    List.of(ing("Whole wheat flour", "30g"), ing("Jowar flour", "10g"), ing("Bajra flour", "10g"))),
                new CatalogItem("Dal Tadka (Yellow Moong & Toor Dal with Cumin & Garlic)", 180, "1.2 bowls", 110, 6.5, 16.0, 2.8, 4.5, 130,
                    List.of(ing("Yellow moong dal", "30g"), ing("Toor dal", "25g"), ing("Garlic", "4g"), ing("Cumin", "2g"))),
                new CatalogItem("Bhindi Masala (Spiced Okra with Amchur & Onion)", 120, "1 katori", 85, 2.2, 8.5, 4.8, 3.8, 95,
                    List.of(ing("Okra (bhindi)", "95g"), ing("Onion", "20g"), ing("Amchur", "2g"), ing("Sunflower oil", "5ml"))),
                new CatalogItem("Cold-Pressed Sunflower Tadka Oil", 6, "1 tsp", 884, 0.0, 0.0, 100.0, 0.0, 0,
                    List.of(ing("Cold-pressed sunflower oil", "6ml"))),
                new CatalogItem("Indian Kachumber Salad (Cucumber, Tomato, Onion, Lemon & Jeera)", 100, "1 bowl", 22, 1.0, 4.2, 0.2, 1.8, 15,
                    List.of(ing("Cucumber", "50g"), ing("Tomato", "30g"), ing("Onion", "15g"), ing("Lemon juice", "5ml")))
            )));

        list.add(new CatalogMeal("LUNCH", "Jowar Bhakri, Lauki Chana Dal & Fresh Curd", "01:30 PM", "Maharashtrian",
            "Pat sorghum bhakri on hot skillet; pair with bottle gourd Bengal gram curry and probiotic dahi.",
            LACTO_VEG_PLUS, true, true, true,
            List.of(
                new CatalogItem("Jowar Bhakri (Sorghum Flatbread)", 90, "2 bhakris", 235, 8.2, 48.0, 1.8, 9.0, 4,
                    List.of(ing("Jowar (sorghum) flour", "65g"), ing("Warm water", "25ml"))),
                new CatalogItem("Lauki Chana Dal Sabzi (Bottle Gourd with Bengal Gram)", 180, "1.2 bowls", 75, 3.8, 10.5, 1.8, 4.0, 90,
                    List.of(ing("Bottle gourd", "120g"), ing("Chana dal", "35g"), ing("Turmeric", "1g"), ing("Oil", "5ml"))),
                new CatalogItem("Cold-Pressed Sunflower Tadka Oil", 6, "1 tsp", 884, 0.0, 0.0, 100.0, 0.0, 0,
                    List.of(ing("Cold-pressed sunflower oil", "6ml"))),
                new CatalogItem("Fresh Set Dahi (Indian Probiotic Curd)", 120, "1 katori", 62, 3.8, 4.5, 3.2, 0.0, 40,
                    List.of(ing("Curd", "120g")))
            )));

        list.add(new CatalogMeal("LUNCH", "Steamed Brown Rice, Lauki Chana Dal & Kachumber", "01:30 PM", "Pan-Indian",
            "Pair wholesome cooked brown basmati rice with bottle gourd lentil curry and fresh salad.",
            ALL_DIETS, true, true, true,
            List.of(
                new CatalogItem("Brown Basmati Rice (Cooked)", 140, "1 bowl", 112, 2.6, 23.5, 0.9, 1.8, 5,
                    List.of(ing("Brown basmati rice", "50g"), ing("Water", "90ml"))),
                new CatalogItem("Lauki Chana Dal Sabzi (Bottle Gourd with Bengal Gram)", 190, "1.2 bowls", 75, 3.8, 10.5, 1.8, 4.0, 90,
                    List.of(ing("Bottle gourd", "125g"), ing("Chana dal", "40g"), ing("Turmeric", "1g"))),
                new CatalogItem("Cold-Pressed Sunflower Tadka Oil", 6, "1 tsp", 884, 0.0, 0.0, 100.0, 0.0, 0,
                    List.of(ing("Cold-pressed sunflower oil", "6ml"))),
                new CatalogItem("Indian Kachumber Salad (Cucumber, Tomato, Onion, Lemon & Jeera)", 100, "1 bowl", 22, 1.0, 4.2, 0.2, 1.8, 15,
                    List.of(ing("Cucumber", "50g"), ing("Tomato", "35g"), ing("Lemon juice", "5ml")))
            )));

        list.add(new CatalogMeal("LUNCH", "Brown Basmati Rice, Rajma Masala & Cucumber Salad", "01:30 PM", "North Indian",
            "Pressure-cook soaked red kidney beans in tomato-ginger masala; serve over steamed brown basmati rice.",
            ALL_DIETS, false, true, true,
            List.of(
                new CatalogItem("Brown Basmati Rice (Cooked)", 150, "1 bowl", 112, 2.6, 23.5, 0.9, 1.8, 5,
                    List.of(ing("Brown basmati rice", "55g"), ing("Water", "95ml"))),
                new CatalogItem("Rajma Masala (Kidney Beans Curry)", 180, "1.2 bowls", 130, 7.8, 21.0, 2.5, 6.2, 145,
                    List.of(ing("Kidney beans (rajma)", "65g"), ing("Tomato", "45g"), ing("Ginger", "5g"), ing("Oil", "4ml"))),
                new CatalogItem("Indian Kachumber Salad (Cucumber, Tomato, Onion, Lemon & Jeera)", 100, "1 bowl", 22, 1.0, 4.2, 0.2, 1.8, 15,
                    List.of(ing("Cucumber", "50g"), ing("Tomato", "35g"), ing("Lemon juice", "5ml")))
            )));

        list.add(new CatalogMeal("LUNCH", "Bajra Roti, Palak Paneer & Kachumber Salad", "01:30 PM", "Rajasthani",
            "Prepare pearl millet rotis; serve with blanched spinach & cottage cheese gravy and salad.",
            LACTO_VEG_PLUS, false, true, true,
            List.of(
                new CatalogItem("Bajra Roti (Pearl Millet Flatbread)", 90, "2 rotis", 258, 9.1, 51.0, 3.2, 8.5, 6,
                    List.of(ing("Bajra (pearl millet) flour", "65g"), ing("Water", "25ml"))),
                new CatalogItem("Palak Paneer (Spinach Gravy with Indian Cottage Cheese)", 160, "1 bowl", 160, 9.5, 4.5, 12.0, 3.2, 155,
                    List.of(ing("Spinach", "90g"), ing("Low-fat paneer", "55g"), ing("Garlic", "4g"))),
                new CatalogItem("Indian Kachumber Salad (Cucumber, Tomato, Onion, Lemon & Jeera)", 100, "1 bowl", 22, 1.0, 4.2, 0.2, 1.8, 15,
                    List.of(ing("Cucumber", "50g"), ing("Tomato", "30g"), ing("Onion", "20g")))
            )));

        list.add(new CatalogMeal("LUNCH", "Brown Rice, Homestyle Chicken Curry & Okra Stir-Fry", "01:30 PM", "Pan-Indian",
            "Simmer skinless chicken in onion-tomato-spice broth; pair with brown rice and bhindi sabzi.",
            NON_VEG_ONLY, true, true, true,
            List.of(
                new CatalogItem("Brown Basmati Rice (Cooked)", 140, "1 bowl", 112, 2.6, 23.5, 0.9, 1.8, 5,
                    List.of(ing("Brown basmati rice", "50g"))),
                new CatalogItem("Homestyle Chicken Curry (Tariwala Chicken)", 160, "1 bowl", 140, 18.0, 3.5, 6.0, 1.2, 150,
                    List.of(ing("Skinless chicken", "110g"), ing("Tomato", "30g"), ing("Ginger-garlic", "8g"), ing("Oil", "4ml"))),
                new CatalogItem("Bhindi Masala (Spiced Okra with Amchur & Onion)", 100, "1 katori", 85, 2.2, 8.5, 4.8, 3.8, 90,
                    List.of(ing("Okra", "85g"), ing("Onion", "15g")))
            )));

        list.add(new CatalogMeal("LUNCH", "Steamed Jeera Rice, Chole Masala & Green Salad", "01:30 PM", "Punjabi",
            "Cook soaked chickpeas with roasted cumin, coriander, and ginger; serve with jeera rice and salad.",
            ALL_DIETS, false, true, true,
            List.of(
                new CatalogItem("Steamed Jeera Rice", 140, "1 bowl", 125, 2.5, 26.0, 1.2, 0.8, 35,
                    List.of(ing("Basmati rice", "50g"), ing("Cumin seeds", "2g"))),
                new CatalogItem("Chole (Spiced Chickpea Masala)", 170, "1.1 bowls", 145, 8.2, 22.5, 3.5, 6.8, 155,
                    List.of(ing("Kabuli chana (chickpeas)", "65g"), ing("Tomato", "45g"), ing("Ginger", "5g"), ing("Oil", "4ml"))),
                new CatalogItem("Indian Kachumber Salad (Cucumber, Tomato, Onion, Lemon & Jeera)", 100, "1 bowl", 22, 1.0, 4.2, 0.2, 1.8, 15,
                    List.of(ing("Cucumber", "50g"), ing("Tomato", "30g"), ing("Lemon juice", "5ml")))
            )));

        list.add(new CatalogMeal("LUNCH", "Jowar Bhakri, Baingan Bharta & Moong Dal", "01:30 PM", "Maharashtrian",
            "Roast eggplant over flame, mash with herbs and spices; serve with jowar bhakri and light moong dal.",
            ALL_DIETS, true, true, true,
            List.of(
                new CatalogItem("Jowar Bhakri (Sorghum Flatbread)", 90, "2 bhakris", 235, 8.2, 48.0, 1.8, 9.0, 4,
                    List.of(ing("Jowar flour", "65g"))),
                new CatalogItem("Baingan Bharta (Roasted Mashed Eggplant with Herbs)", 140, "1 bowl", 82, 1.8, 7.5, 5.0, 3.5, 95,
                    List.of(ing("Eggplant", "110g"), ing("Tomato", "20g"), ing("Oil", "4ml"))),
                new CatalogItem("Dal Tadka (Yellow Moong & Toor Dal with Cumin & Garlic)", 140, "1 bowl", 110, 6.5, 16.0, 2.8, 4.5, 120,
                    List.of(ing("Yellow moong dal", "45g"), ing("Cumin", "2g")))
            )));

        // ==================== EVENING SNACK ====================
        list.add(new CatalogMeal("EVENING_SNACK", "Sprouted Moong & Kala Chana Chaat", "05:00 PM", "Pan-Indian",
            "Toss steamed sprouted moong and black chickpeas with lemon juice, cucumber, and roasted cumin.",
            ALL_DIETS, true, true, true,
            List.of(new CatalogItem("Sprouted Moong & Kala Chana Chaat (with Lemon & Onion)", 120, "1 plate", 125, 8.5, 21.0, 1.2, 6.5, 65,
                List.of(ing("Sprouted moong", "60g"), ing("Kala chana", "35g"), ing("Cucumber", "20g"), ing("Lemon juice", "5ml"))))));

        list.add(new CatalogMeal("EVENING_SNACK", "Roasted Desi Makhana & Green Tea", "05:00 PM", "North Indian",
            "Dry-roast foxnuts with black pepper and turmeric; serve with unsweetened green tea.",
            ALL_DIETS, true, true, true,
            List.of(
                new CatalogItem("Roasted Desi Makhana (Foxnuts with Turmeric & Rock Salt)", 35, "1 bowl", 350, 9.7, 76.0, 1.0, 14.5, 25,
                    List.of(ing("Foxnuts (makhana)", "35g"))),
                new CatalogItem("Unsweetened Green Tea", 200, "1 cup", 2, 0.0, 0.4, 0.0, 0.0, 2,
                    List.of(ing("Green tea leaves", "2g"), ing("Water", "200ml")))
            )));

        list.add(new CatalogMeal("EVENING_SNACK", "Bhuna Chana with Spiced Chaas", "05:00 PM", "North Indian",
            "Pair crunchy roasted Bengal gram with cooling cumin buttermilk.",
            LACTO_VEG_PLUS, true, true, true,
            List.of(
                new CatalogItem("Bhuna Chana (Roasted Whole Bengal Gram)", 35, "1 bowl", 360, 19.0, 58.0, 5.5, 15.0, 40,
                    List.of(ing("Roasted Bengal gram", "35g"))),
                new CatalogItem("Spiced Tadka Chaas (Chilled Buttermilk with Jeera & Curry Leaves)", 200, "1 glass", 28, 1.8, 2.5, 1.0, 0.2, 75,
                    List.of(ing("Curd", "60g"), ing("Water", "140ml")))
            )));

        list.add(new CatalogMeal("EVENING_SNACK", "Steamed Vegetable Soup & Roasted Seeds", "05:00 PM", "Pan-Indian",
            "Simmer bottle gourd, carrot, and herbs into a clear warm soup; sprinkle roasted pumpkin seeds.",
            ALL_DIETS, true, true, true,
            List.of(
                new CatalogItem("Clear Bottle Gourd & Carrot Soup", 220, "1 bowl", 35, 1.5, 6.0, 0.8, 1.8, 110,
                    List.of(ing("Bottle gourd", "90g"), ing("Carrot", "40g"), ing("Black pepper", "1g"))),
                new CatalogItem("Roasted Pumpkin & Sunflower Seeds", 20, "1.5 tbsp", 560, 25.0, 14.0, 46.0, 7.0, 12,
                    List.of(ing("Pumpkin seeds", "12g"), ing("Sunflower seeds", "8g")))
            )));

        // ==================== DINNER ====================
        list.add(new CatalogMeal("DINNER", "Moong Dal Khichdi with Lauki & Probiotic Curd", "08:00 PM", "Comfort Indian",
            "Cook split yellow moong dal and rice with cumin, turmeric, and bottle gourd; serve with fresh curd.",
            LACTO_VEG_PLUS, true, true, true,
            List.of(
                new CatalogItem("Moong Dal Khichdi (Cooked with Jeera)", 240, "1.5 bowls", 115, 5.8, 20.0, 1.5, 3.5, 110,
                    List.of(ing("Yellow moong dal", "45g"), ing("Rice", "45g"), ing("Bottle gourd", "40g"), ing("Cumin", "2g"))),
                new CatalogItem("Fresh Set Dahi (Indian Probiotic Curd)", 120, "1 katori", 62, 3.8, 4.5, 3.2, 0.0, 40,
                    List.of(ing("Fresh curd", "120g")))
            )));

        list.add(new CatalogMeal("DINNER", "Jowar Bhakri with Bhindi Masala & Dal Tadka", "08:00 PM", "Maharashtrian",
            "Light millet bhakris paired with dry okra stir-fry and light tempered moong dal.",
            ALL_DIETS, true, true, true,
            List.of(
                new CatalogItem("Jowar Bhakri (Sorghum Flatbread)", 85, "2 small bhakris", 235, 8.2, 48.0, 1.8, 9.0, 4,
                    List.of(ing("Jowar flour", "60g"))),
                new CatalogItem("Bhindi Masala (Spiced Okra with Amchur & Onion)", 110, "1 katori", 85, 2.2, 8.5, 4.8, 3.8, 95,
                    List.of(ing("Okra", "90g"), ing("Onion", "15g"))),
                new CatalogItem("Cold-Pressed Sunflower Tadka Oil", 6, "1 tsp", 884, 0.0, 0.0, 100.0, 0.0, 0,
                    List.of(ing("Cold-pressed sunflower oil", "6ml"))),
                new CatalogItem("Dal Tadka (Yellow Moong & Toor Dal with Cumin & Garlic)", 140, "1 bowl", 110, 6.5, 16.0, 2.8, 4.5, 120,
                    List.of(ing("Yellow moong dal", "40g"), ing("Garlic", "3g")))
            )));

        list.add(new CatalogMeal("DINNER", "Bajra Roti with Lauki Chana Dal & Kachumber", "08:00 PM", "Millet-Based",
            "Light pearl millet rotis served with bottle gourd lentil stew and crisp kachumber.",
            ALL_DIETS, true, true, true,
            List.of(
                new CatalogItem("Bajra Roti (Pearl Millet Flatbread)", 85, "2 small rotis", 258, 9.1, 51.0, 3.2, 8.5, 6,
                    List.of(ing("Bajra flour", "60g"))),
                new CatalogItem("Lauki Chana Dal Sabzi (Bottle Gourd with Bengal Gram)", 180, "1.2 bowls", 75, 3.8, 10.5, 1.8, 4.0, 90,
                    List.of(ing("Bottle gourd", "120g"), ing("Chana dal", "35g"), ing("Turmeric", "1g"))),
                new CatalogItem("Cold-Pressed Sunflower Tadka Oil", 6, "1 tsp", 884, 0.0, 0.0, 100.0, 0.0, 0,
                    List.of(ing("Cold-pressed sunflower oil", "6ml"))),
                new CatalogItem("Indian Kachumber Salad (Cucumber, Tomato, Onion, Lemon & Jeera)", 100, "1 bowl", 22, 1.0, 4.2, 0.2, 1.8, 15,
                    List.of(ing("Cucumber", "55g"), ing("Tomato", "30g"), ing("Lemon juice", "5ml")))
            )));

        list.add(new CatalogMeal("DINNER", "Multigrain Phulka with Lauki Chana Dal & Kachumber", "08:00 PM", "North Indian",
            "Light whole-grain phulkas served with soothing bottle gourd lentil curry and fresh salad.",
            ALL_DIETS, true, true, true,
            List.of(
                new CatalogItem("Multigrain Phulka (Whole Wheat, Jowar & Bajra)", 70, "2 phulkas", 240, 9.5, 46.0, 2.0, 7.5, 5,
                    List.of(ing("Whole wheat flour", "30g"), ing("Jowar flour", "10g"), ing("Bajra flour", "10g"))),
                new CatalogItem("Lauki Chana Dal Sabzi (Bottle Gourd with Bengal Gram)", 180, "1.2 bowls", 75, 3.8, 10.5, 1.8, 4.0, 90,
                    List.of(ing("Bottle gourd", "120g"), ing("Chana dal", "35g"), ing("Turmeric", "1g"))),
                new CatalogItem("Indian Kachumber Salad (Cucumber, Tomato, Onion, Lemon & Jeera)", 100, "1 bowl", 22, 1.0, 4.2, 0.2, 1.8, 15,
                    List.of(ing("Cucumber", "55g"), ing("Tomato", "30g"), ing("Lemon juice", "5ml")))
            )));

        list.add(new CatalogMeal("DINNER", "Vegetable Khichdi with Roasted Baingan Bharta", "08:00 PM", "Gujarati",
            "Light dairy-free millet & moong khichdi paired with smoky roasted eggplant.",
            ALL_DIETS, true, true, true,
            List.of(
                new CatalogItem("Moong Dal Khichdi (Cooked with Jeera)", 220, "1.5 bowls", 115, 5.8, 20.0, 1.5, 3.5, 105,
                    List.of(ing("Yellow moong dal", "45g"), ing("Rice", "40g"), ing("Cumin", "2g"))),
                new CatalogItem("Baingan Bharta (Roasted Mashed Eggplant with Herbs)", 130, "1 katori", 82, 1.8, 7.5, 5.0, 3.5, 90,
                    List.of(ing("Eggplant", "105g"), ing("Tomato", "20g"), ing("Oil", "4ml")))
            )));

        list.add(new CatalogMeal("DINNER", "Tandoori Chicken Tikka with Kachumber & Phulka", "08:00 PM", "North Indian",
            "Grill yogurt-marinated skinless chicken breast; serve with fresh kachumber and multigrain phulka.",
            NON_VEG_ONLY, true, true, true,
            List.of(
                new CatalogItem("Tandoori Chicken Tikka (Skinless Breast in Yogurt Marinade)", 140, "5 pieces", 150, 26.0, 2.0, 4.2, 0.5, 160,
                    List.of(ing("Skinless chicken breast", "120g"), ing("Curd marinade", "15g"), ing("Ginger-garlic", "5g"))),
                new CatalogItem("Multigrain Phulka (Whole Wheat, Jowar & Bajra)", 70, "2 phulkas", 240, 9.5, 46.0, 2.0, 7.5, 5,
                    List.of(ing("Multigrain flour", "50g"))),
                new CatalogItem("Indian Kachumber Salad (Cucumber, Tomato, Onion, Lemon & Jeera)", 100, "1 bowl", 22, 1.0, 4.2, 0.2, 1.8, 15,
                    List.of(ing("Cucumber", "50g"), ing("Tomato", "35g")))
            )));

        list.add(new CatalogMeal("DINNER", "Bajra Roti with Palak Tofu & Kachumber", "08:00 PM", "Millet-Based",
            "Serve warm pearl millet rotis with iron-rich spinach and soft tofu curry.",
            ALL_DIETS, false, true, true,
            List.of(
                new CatalogItem("Bajra Roti (Pearl Millet Flatbread)", 85, "2 small rotis", 258, 9.1, 51.0, 3.2, 8.5, 6,
                    List.of(ing("Bajra flour", "60g"))),
                new CatalogItem("Palak Tofu Curry", 160, "1 bowl", 115, 8.5, 5.0, 7.0, 3.5, 130,
                    List.of(ing("Spinach", "90g"), ing("Tofu", "60g"), ing("Garlic", "4g"))),
                new CatalogItem("Indian Kachumber Salad (Cucumber, Tomato, Onion, Lemon & Jeera)", 100, "1 bowl", 22, 1.0, 4.2, 0.2, 1.8, 15,
                    List.of(ing("Cucumber", "50g"), ing("Tomato", "35g")))
            )));

        // ==================== BEDTIME ====================
        list.add(new CatalogMeal("BEDTIME", "Haldi Doodh (Turmeric Golden Milk)", "10:00 PM", "Ayurvedic",
            "Warm low-fat milk with 1/4 tsp turmeric and a pinch of black pepper.",
            LACTO_VEG_PLUS, true, true, true,
            List.of(new CatalogItem("Haldi Doodh (Turmeric Golden Milk with Cow Milk & Black Pepper)", 200, "1 glass", 58, 3.5, 5.0, 2.5, 0.2, 42,
                List.of(ing("Low-fat milk", "200ml"), ing("Turmeric", "1g"), ing("Black pepper", "0.5g"))))));

        list.add(new CatalogMeal("BEDTIME", "Chamomile, Ginger & Turmeric Herbal Infusion", "10:00 PM", "Ayurvedic",
            "Steep chamomile and fresh ginger with a pinch of turmeric in warm water.",
            ALL_DIETS, true, true, true,
            List.of(new CatalogItem("Chamomile Turmeric Herbal Tea", 200, "1 cup", 6, 0.1, 1.2, 0.0, 0.2, 2,
                List.of(ing("Chamomile flowers", "3g"), ing("Turmeric", "1g"), ing("Water", "200ml"))))));

        list.add(new CatalogMeal("BEDTIME", "Warm Spiced Almond Milk with Cardamom", "10:00 PM", "North Indian",
            "Simmer unsweetened almond milk with crushed green cardamom and nutmeg.",
            ALL_DIETS, true, true, true,
            List.of(new CatalogItem("Unsweetened Spiced Almond Drink", 200, "1 cup", 28, 1.0, 1.2, 2.2, 0.5, 35,
                List.of(ing("Almond drink", "195ml"), ing("Cardamom", "1g"))))));

        return Collections.unmodifiableList(list);
    }
}
