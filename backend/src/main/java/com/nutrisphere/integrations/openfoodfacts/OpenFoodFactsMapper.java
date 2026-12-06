package com.nutrisphere.integrations.openfoodfacts;

import com.nutrisphere.nutrition.food.FoodItem;
import org.springframework.stereotype.Component;

import java.util.Map;

@Component
public class OpenFoodFactsMapper {

    public FoodItem mapToFoodItem(Map<String, Object> product) {
        if (product == null || product.isEmpty()) return null;

        String name = (String) product.getOrDefault("product_name", product.getOrDefault("product_name_en", "Unknown Product"));
        String brand = (String) product.getOrDefault("brands", "OpenFoodFacts");
        String barcode = String.valueOf(product.getOrDefault("code", product.getOrDefault("_id", "")));
        String imageUrl = (String) product.getOrDefault("image_url", product.getOrDefault("image_front_url", null));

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

        Object nutrimentsObj = product.get("nutriments");
        if (nutrimentsObj instanceof Map<?, ?> nutriments) {
            calories = getDouble(nutriments, "energy-kcal_100g", "energy-kcal");
            protein = getDouble(nutriments, "proteins_100g", "proteins");
            carbs = getDouble(nutriments, "carbohydrates_100g", "carbohydrates");
            fat = getDouble(nutriments, "fat_100g", "fat");
            fiber = getDouble(nutriments, "fiber_100g", "fiber");
            sugar = getDouble(nutriments, "sugars_100g", "sugars");

            // In OpenFoodFacts v2, *_100g nutrients are in SI units unless sodium_unit says "mg".
            Double sodiumRaw = getDouble(nutriments, "sodium_100g", "sodium");
            if (sodiumRaw != null) {
                Object sodUnit = nutriments.get("sodium_unit");
                String unit = sodUnit != null ? String.valueOf(sodUnit).trim().toLowerCase() : "g";
                sodium = "mg".equals(unit) ? sodiumRaw : Math.round((sodiumRaw * 1000.0) * 10.0) / 10.0;
            }
            Double ironRaw = getDouble(nutriments, "iron_100g", "iron");
            if (ironRaw != null) {
                Object ironUnit = nutriments.get("iron_unit");
                String unit = ironUnit != null ? String.valueOf(ironUnit).trim().toLowerCase() : "g";
                iron = "mg".equals(unit) ? ironRaw : Math.round((ironRaw * 1000.0) * 100.0) / 100.0;
            }
            Double caRaw = getDouble(nutriments, "calcium_100g", "calcium");
            if (caRaw != null) {
                Object caUnit = nutriments.get("calcium_unit");
                String unit = caUnit != null ? String.valueOf(caUnit).trim().toLowerCase() : "g";
                calcium = "mg".equals(unit) ? caRaw : Math.round((caRaw * 1000.0) * 10.0) / 10.0;
            }
            vitaminB12 = getDouble(nutriments, "vitamin-b12_100g");
            vitaminD = getDouble(nutriments, "vitamin-d_100g");
            Double znRaw = getDouble(nutriments, "zinc_100g", "zinc");
            if (znRaw != null) {
                Object znUnit = nutriments.get("zinc_unit");
                String unit = znUnit != null ? String.valueOf(znUnit).trim().toLowerCase() : "g";
                zinc = "mg".equals(unit) ? znRaw : Math.round((znRaw * 1000.0) * 100.0) / 100.0;
            }
        }

        return FoodItem.builder()
                .name(name)
                .brand(brand)
                .category("Packaged Food")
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
                .source("OPENFOODFACTS")
                .sourceVersion("OFF-v2")
                .externalId(barcode)
                .imageUrl(imageUrl)
                .active(true)
                .build();
    }

    private Double getDouble(Map<?, ?> map, String... keys) {
        for (String k : keys) {
            Object val = map.get(k);
            if (val instanceof Number n) {
                return n.doubleValue();
            } else if (val instanceof String s && !s.isBlank()) {
                try {
                    return Double.parseDouble(s.trim());
                } catch (NumberFormatException ignored) {}
            }
        }
        return null;
    }
}
