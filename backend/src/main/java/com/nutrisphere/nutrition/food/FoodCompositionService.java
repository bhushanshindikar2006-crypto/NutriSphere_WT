package com.nutrisphere.nutrition.food;

import com.nutrisphere.integrations.ai.AIMealGenerationService.GeneratedIngredient;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Slf4j
public class FoodCompositionService {

    private static final Set<String> STOP_TOKENS = Set.of(
        "with", "bowl", "plate", "cup", "cups", "meal", "dish", "fresh", "warm",
        "cold", "mild", "spicy", "light", "style", "homemade", "indian", "cooked",
        "boiled", "fried", "steamed", "roasted", "grilled", "baked", "curry",
        "gravy", "masala", "tadka", "salad", "soup", "sauce", "portion", "serving", "raw"
    );

    private final FoodRepository foodRepo;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ResolvedNutrientProfile {
        private Long foodItemId;
        private String foodName;
        private double quantityG;
        private Double calories;
        private Double proteinG;
        private Double carbsG;
        private Double fatG;
        private Double fiberG;
        private Double sodiumMg;
        private Double ironMg;
        private Double calciumMg;
        private Double vitaminB12Mcg;
        private Double vitaminDMcg;
        private Double zincMg;
        private boolean unmatched;
        private String source; // e.g. "IFCT_2017", "IFCT_2017_INGREDIENT_SUM", "UNMATCHED_REVIEW"
        private String sourceVersion; // e.g. "IFCT-2017-v1"
    }

    /**
     * Resolves an ingredient or dish strictly against the verified FoodItem composition database.
     * Never fabricates placeholder calorie/macro values when no verified match exists,
     * preserves exact 0g when quantityG == 0, and flags negative quantities as invalid.
     */
    public ResolvedNutrientProfile resolveNutrients(String rawFoodName, double quantityG) {
        if (Double.isNaN(quantityG) || Double.isInfinite(quantityG) || quantityG < 0) {
            return ResolvedNutrientProfile.builder()
                .foodName(rawFoodName)
                .quantityG(quantityG)
                .unmatched(true)
                .source("INVALID_QUANTITY")
                .build();
        }
        String query = cleanFoodName(rawFoodName);
        if (query.isBlank()) {
            return unmatchedProfile(rawFoodName, quantityG);
        }

        // 1. Direct match in food_items database (preferring raw vs cooked alignment)
        List<FoodItem> directMatches = foodRepo.findTop5ByActiveTrueAndNameContainingIgnoreCase(query);
        if (directMatches != null && !directMatches.isEmpty()) {
            FoodItem best = pickBestStateMatch(rawFoodName, directMatches);
            return calculateFromFoodItem(best, quantityG);
        }

        // 2. Meaningful culinary token match (>=3 chars so dal, egg, oil, til, gur match) with word-boundary check
        String[] tokens = query.split("\\s+");
        for (String token : tokens) {
            if (token.length() >= 3 && !STOP_TOKENS.contains(token)) {
                List<FoodItem> tokenMatches = foodRepo.findTop5ByActiveTrueAndNameContainingIgnoreCase(token);
                if (tokenMatches != null && !tokenMatches.isEmpty()) {
                    List<FoodItem> wordMatched = new ArrayList<>();
                    for (FoodItem candidate : tokenMatches) {
                        if (candidate.getName() != null && containsWholeWord(candidate.getName(), token)) {
                            wordMatched.add(candidate);
                        }
                    }
                    if (!wordMatched.isEmpty()) {
                        return calculateFromFoodItem(pickBestStateMatch(rawFoodName, wordMatched), quantityG);
                    }
                }
            }
        }

        log.debug("Ingredient could not be matched against verified food composition DB: '{}'. Marked unmatched.", rawFoodName);
        return unmatchedProfile(rawFoodName, quantityG);
    }

    /**
     * Computes nutrient totals by summing individual ingredients using food-specific
     * household unit/density conversions (zero hardcoded global cup/piece/ml assumptions).
     */
    public ResolvedNutrientProfile resolveNutrientsFromIngredients(
            String dishName,
            List<GeneratedIngredient> ingredients,
            double fallbackTotalG) {
        if (ingredients == null || ingredients.isEmpty()) {
            return resolveNutrients(dishName, fallbackTotalG);
        }

        int matchedCount = 0;
        int unparseableOrUnmatched = 0;
        double sumCal = 0, sumProt = 0, sumCarbs = 0, sumFat = 0, sumFib = 0, sumSod = 0;
        double sumFe = 0, sumCa = 0, sumB12 = 0, sumVitD = 0, sumZn = 0;
        boolean hasFib = false, hasSod = false, hasFe = false, hasCa = false, hasB12 = false, hasVitD = false, hasZn = false;
        double totalWeightG = 0;

        for (GeneratedIngredient ing : ingredients) {
            if (ing == null || ing.getName() == null || ing.getName().isBlank()) continue;
            Double parsedQty = PortionConversionUtils.parseIngredientGrams(ing.getName(), ing.getQuantity());
            if (parsedQty == null || parsedQty < 0) {
                unparseableOrUnmatched++;
                continue;
            }
            if (parsedQty == 0.0) {
                matchedCount++;
                continue;
            }
            ResolvedNutrientProfile p = resolveNutrients(ing.getName(), parsedQty);
            if (!p.isUnmatched() && p.getCalories() != null) {
                matchedCount++;
                totalWeightG += parsedQty;
                sumCal += p.getCalories();
                sumProt += p.getProteinG() != null ? p.getProteinG() : 0.0;
                sumCarbs += p.getCarbsG() != null ? p.getCarbsG() : 0.0;
                sumFat += p.getFatG() != null ? p.getFatG() : 0.0;
                if (p.getFiberG() != null) { sumFib += p.getFiberG(); hasFib = true; }
                if (p.getSodiumMg() != null) { sumSod += p.getSodiumMg(); hasSod = true; }
                if (p.getIronMg() != null) { sumFe += p.getIronMg(); hasFe = true; }
                if (p.getCalciumMg() != null) { sumCa += p.getCalciumMg(); hasCa = true; }
                if (p.getVitaminB12Mcg() != null) { sumB12 += p.getVitaminB12Mcg(); hasB12 = true; }
                if (p.getVitaminDMcg() != null) { sumVitD += p.getVitaminDMcg(); hasVitD = true; }
                if (p.getZincMg() != null) { sumZn += p.getZincMg(); hasZn = true; }
            } else {
                unparseableOrUnmatched++;
            }
        }

        if (matchedCount == 0) {
            return resolveNutrients(dishName, fallbackTotalG);
        }

        boolean partial = unparseableOrUnmatched > 0;
        return ResolvedNutrientProfile.builder()
            .foodItemId(null)
            .foodName(dishName != null ? dishName : "Composed Dish")
            .quantityG(round1(totalWeightG))
            .calories(round1(sumCal))
            .proteinG(round1(sumProt))
            .carbsG(round1(sumCarbs))
            .fatG(round1(sumFat))
            .fiberG(hasFib ? round1(sumFib) : null)
            .sodiumMg(hasSod ? round1(sumSod) : null)
            .ironMg(hasFe ? round1(sumFe) : null)
            .calciumMg(hasCa ? round1(sumCa) : null)
            .vitaminB12Mcg(hasB12 ? round2(sumB12) : null)
            .vitaminDMcg(hasVitD ? round2(sumVitD) : null)
            .zincMg(hasZn ? round1(sumZn) : null)
            .unmatched(partial)
            .source(partial ? "PARTIAL_INGREDIENT_MATCH" : "IFCT_2017_INGREDIENT_SUM")
            .sourceVersion("IFCT-2017-v1")
            .build();
    }

    private FoodItem pickBestStateMatch(String rawFoodName, List<FoodItem> candidates) {
        if (candidates.size() == 1 || rawFoodName == null) {
            return candidates.get(0);
        }
        String q = rawFoodName.toLowerCase(Locale.ROOT);
        boolean wantRaw = q.contains("raw") || q.contains("uncooked") || q.contains("dry");
        boolean wantCooked = q.contains("cooked") || q.contains("boiled") || q.contains("steamed");
        if (!wantRaw && !wantCooked) {
            return candidates.get(0);
        }
        for (FoodItem c : candidates) {
            String name = c.getName() != null ? c.getName().toLowerCase(Locale.ROOT) : "";
            if (wantRaw && (name.contains("raw") || name.contains("dry"))) return c;
            if (wantCooked && (name.contains("cooked") || name.contains("boiled") || name.contains("steamed"))) return c;
        }
        return candidates.get(0);
    }

    private ResolvedNutrientProfile unmatchedProfile(String rawFoodName, double quantityG) {
        return ResolvedNutrientProfile.builder()
            .foodItemId(null)
            .foodName(rawFoodName)
            .quantityG(quantityG)
            .calories(null)
            .proteinG(null)
            .carbsG(null)
            .fatG(null)
            .fiberG(null)
            .sodiumMg(null)
            .ironMg(null)
            .calciumMg(null)
            .vitaminB12Mcg(null)
            .vitaminDMcg(null)
            .zincMg(null)
            .unmatched(true)
            .source("UNMATCHED_REVIEW")
            .sourceVersion(null)
            .build();
    }

    private ResolvedNutrientProfile calculateFromFoodItem(FoodItem item, double quantityG) {
        double factor = quantityG / 100.0;
        return ResolvedNutrientProfile.builder()
            .foodItemId(item.getId())
            .foodName(item.getName())
            .quantityG(quantityG)
            .calories(item.getCaloriesPer100g() != null ? round1(item.getCaloriesPer100g() * factor) : null)
            .proteinG(item.getProteinG() != null ? round1(item.getProteinG() * factor) : null)
            .carbsG(item.getCarbsG() != null ? round1(item.getCarbsG() * factor) : null)
            .fatG(item.getFatG() != null ? round1(item.getFatG() * factor) : null)
            .fiberG(item.getFiberG() != null ? round1(item.getFiberG() * factor) : null)
            .sodiumMg(item.getSodiumMg() != null ? round1(item.getSodiumMg() * factor) : null)
            .ironMg(item.getIronMg() != null ? round1(item.getIronMg() * factor) : null)
            .calciumMg(item.getCalciumMg() != null ? round1(item.getCalciumMg() * factor) : null)
            .vitaminB12Mcg(item.getVitaminB12Mcg() != null ? round2(item.getVitaminB12Mcg() * factor) : null)
            .vitaminDMcg(item.getVitaminDMcg() != null ? round2(item.getVitaminDMcg() * factor) : null)
            .zincMg(item.getZincMg() != null ? round1(item.getZincMg() * factor) : null)
            .unmatched(item.getCaloriesPer100g() == null)
            .source(item.getSource() != null ? item.getSource() : "IFCT_2017")
            .sourceVersion(item.getSourceVersion() != null ? item.getSourceVersion() : "IFCT-2017-v1")
            .build();
    }

    private String cleanFoodName(String name) {
        if (name == null) return "";
        return name.toLowerCase(Locale.ROOT)
            .replaceAll("\\(.*?\\)", "")
            .replaceAll("[^a-z0-9\\s]", " ")
            .trim();
    }

    private boolean containsWholeWord(String text, String word) {
        return Pattern.compile("\\b" + Pattern.quote(word) + "\\b", Pattern.CASE_INSENSITIVE)
            .matcher(text).find();
    }

    private static double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }

    private static double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }
}
