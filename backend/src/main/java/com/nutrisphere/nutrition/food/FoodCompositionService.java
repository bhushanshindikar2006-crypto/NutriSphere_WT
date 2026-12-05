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
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Slf4j
public class FoodCompositionService {

    private static final Set<String> STOP_TOKENS = Set.of(
        "with", "bowl", "plate", "cup", "cups", "meal", "dish", "fresh", "warm",
        "cold", "mild", "spicy", "light", "style", "homemade", "indian", "cooked",
        "boiled", "fried", "steamed", "roasted", "grilled", "baked", "curry",
        "gravy", "masala", "tadka", "salad", "soup", "sauce", "portion", "serving"
    );

    private static final Pattern QTY_NUMBER_PATTERN = Pattern.compile("(\\d+(?:\\.\\d+)?)");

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
        private boolean unmatched;
        private String source; // e.g. "IFCT_2017", "IFCT_2017_INGREDIENT_SUM", "UNMATCHED_REVIEW"
        private String sourceVersion; // e.g. "IFCT-2017-v1"
    }

    /**
     * Resolves an ingredient or dish strictly against the verified FoodItem composition database.
     * Never fabricates placeholder calorie/macro values when no verified match exists.
     */
    public ResolvedNutrientProfile resolveNutrients(String rawFoodName, double quantityG) {
        double safeQuantity = quantityG > 0 ? quantityG : 100.0;
        String query = cleanFoodName(rawFoodName);
        if (query.isBlank()) {
            return unmatchedProfile(rawFoodName, safeQuantity);
        }

        // 1. Direct match in food_items database
        List<FoodItem> directMatches = foodRepo.findTop5ByActiveTrueAndNameContainingIgnoreCase(query);
        if (directMatches != null && !directMatches.isEmpty()) {
            return calculateFromFoodItem(directMatches.get(0), safeQuantity);
        }

        // 2. Meaningful culinary token match with word-boundary validation (skip stop words)
        String[] tokens = query.split("\\s+");
        for (String token : tokens) {
            if (token.length() >= 4 && !STOP_TOKENS.contains(token)) {
                List<FoodItem> tokenMatches = foodRepo.findTop5ByActiveTrueAndNameContainingIgnoreCase(token);
                if (tokenMatches != null && !tokenMatches.isEmpty()) {
                    for (FoodItem candidate : tokenMatches) {
                        if (candidate.getName() != null && containsWholeWord(candidate.getName(), token)) {
                            return calculateFromFoodItem(candidate, safeQuantity);
                        }
                    }
                }
            }
        }

        // 3. Unmatched: return null macros & flag for dietitian clinical review (zero invented values)
        log.debug("Ingredient could not be matched against verified food composition DB: '{}'. Marked unmatched.", rawFoodName);
        return unmatchedProfile(rawFoodName, safeQuantity);
    }

    /**
     * Computes nutrient totals by summing individual ingredients when structured ingredient quantities exist.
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
        boolean hasFib = false, hasSod = false;
        double totalWeightG = 0;

        for (GeneratedIngredient ing : ingredients) {
            if (ing == null || ing.getName() == null || ing.getName().isBlank()) continue;
            Double parsedQty = parseIngredientGrams(ing.getQuantity());
            if (parsedQty == null || parsedQty <= 0) {
                unparseableOrUnmatched++;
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
            .quantityG(totalWeightG > 0 ? round1(totalWeightG) : (fallbackTotalG > 0 ? fallbackTotalG : 100.0))
            .calories(round1(sumCal))
            .proteinG(round1(sumProt))
            .carbsG(round1(sumCarbs))
            .fatG(round1(sumFat))
            .fiberG(hasFib ? round1(sumFib) : null)
            .sodiumMg(hasSod ? round1(sumSod) : null)
            .unmatched(partial)
            .source(partial ? "PARTIAL_INGREDIENT_MATCH" : "IFCT_2017_INGREDIENT_SUM")
            .sourceVersion("IFCT-2017-v1")
            .build();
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

    private Double parseIngredientGrams(String qtyStr) {
        if (qtyStr == null || qtyStr.isBlank()) return null;
        String lower = qtyStr.toLowerCase(Locale.ROOT).trim();
        Matcher m = QTY_NUMBER_PATTERN.matcher(lower);
        if (!m.find()) return null;
        double num = Double.parseDouble(m.group(1));
        if (lower.contains("kg")) return num * 1000.0;
        if (lower.contains("tbsp") || lower.contains("tablespoon")) return num * 15.0;
        if (lower.contains("tsp") || lower.contains("teaspoon")) return num * 5.0;
        if (lower.contains("cup") || lower.contains("katori")) return num * 150.0;
        if (lower.contains("pc") || lower.contains("piece") || lower.contains("slice") || lower.contains("roti")) return num * 35.0;
        return num; // g or ml assumed 1:1 nominal
    }

    private static double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }
}

