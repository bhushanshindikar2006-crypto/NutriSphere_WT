package com.nutrisphere.nutrition.dietplan.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import lombok.Data;

@Data
public class MealItemRequest {
    private Long foodItemId;
    private String foodName;
    private Double quantityG;
    @JsonAlias({"servingUnit"})
    private String servingDescription;
    private Double calories;
    private Double proteinG;
    private Double carbsG;
    private Double fatG;
    private Double fiberG;
    private Double sodiumMg;
    private String notes;
    private java.util.List<MealItemResponse.IngredientDto> ingredients;
}
