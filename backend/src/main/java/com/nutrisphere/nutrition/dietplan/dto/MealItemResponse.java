package com.nutrisphere.nutrition.dietplan.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;

@Data
public class MealItemResponse {
    private Long id;
    private Long foodItemId;
    private String foodName;
    private Double quantityG;
    private String servingDescription;
    private Double calories;
    private Double proteinG;
    private Double carbsG;
    private Double fatG;
    private Double fiberG;
    private Double sodiumMg;
    private String notes;
    private boolean unmatchedIngredient;
    private List<IngredientDto> ingredients;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class IngredientDto {
        private String name;
        private String quantity;
    }
}
