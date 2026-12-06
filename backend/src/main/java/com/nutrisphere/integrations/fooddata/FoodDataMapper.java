package com.nutrisphere.integrations.fooddata;

import com.nutrisphere.nutrition.food.FoodItem;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
public class FoodDataMapper {

    public FoodItem mapToFoodItem(Map<String, Object> food) {
        if (food == null || food.isEmpty()) return null;

        String description = (String) food.getOrDefault("description", "Unknown Food");
        String brandName = (String) food.getOrDefault("brandName", food.getOrDefault("brandOwner", "USDA FoodData"));
        String fdcId = String.valueOf(food.getOrDefault("fdcId", ""));

        Double calories = null;
        Double protein = null;
        Double carbs = null;
        Double fat = null;
        Double fiber = null;
        Double sugar = null;
        Double sodium = null;
        Double iron = null;
        Double calcium = null;
        Double vitaminB12 = null;
        Double vitaminD = null;
        Double zinc = null;

        Object nutrientsObj = food.get("foodNutrients");
        if (nutrientsObj instanceof List<?> nutrients) {
            for (Object n : nutrients) {
                if (n instanceof Map<?, ?> nutrientMap) {
                    String nutrientName = String.valueOf(nutrientMap.get("nutrientName")).toLowerCase();
                    Object unitRaw = nutrientMap.get("unitName");
                    String unitName = (unitRaw != null ? String.valueOf(unitRaw) : "").toLowerCase();
                    Object valObj = nutrientMap.get("value");
                    if (!(valObj instanceof Number num)) continue;
                    double value = num.doubleValue();

                    if (nutrientName.contains("energy") && ("kcal".equals(unitName) || calories == null)) {
                        calories = value;
                    } else if (nutrientName.contains("protein")) {
                        protein = value;
                    } else if (nutrientName.contains("carbohydrate")) {
                        carbs = value;
                    } else if (nutrientName.contains("total lipid") || nutrientName.contains("fat")) {
                        fat = value;
                    } else if (nutrientName.contains("fiber")) {
                        fiber = value;
                    } else if (nutrientName.contains("sugars")) {
                        sugar = value;
                    } else if (nutrientName.contains("sodium")) {
                        sodium = value;
                    } else if (nutrientName.contains("iron")) {
                        iron = value;
                    } else if (nutrientName.contains("calcium")) {
                        calcium = value;
                    } else if (nutrientName.contains("b-12") || nutrientName.contains("b12") || nutrientName.contains("cobalamin")) {
                        vitaminB12 = value;
                    } else if (nutrientName.contains("vitamin d") && (unitName.contains("ug") || unitName.contains("mcg"))) {
                        vitaminD = value;
                    } else if (nutrientName.contains("zinc")) {
                        zinc = value;
                    }
                }
            }
        }

        return FoodItem.builder()
                .name(description)
                .brand(brandName)
                .category("USDA Database")
                .servingSizeG(100.0)
                .servingDescription("100g")
                .caloriesPer100g(calories)
                .proteinG(protein)
                .carbsG(carbs)
                .fatG(fat)
                .fiberG(fiber)
                .sugarG(sugar)
                .sodiumMg(sodium)
                .ironMg(iron)
                .calciumMg(calcium)
                .vitaminB12Mcg(vitaminB12)
                .vitaminDMcg(vitaminD)
                .zincMg(zinc)
                .source("USDA")
                .sourceVersion("USDA-FDC-v1")
                .externalId(fdcId)
                .active(true)
                .build();
    }
}
