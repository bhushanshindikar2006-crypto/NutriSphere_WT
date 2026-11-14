package com.nutrisphere.nutrition.dietplan.dto;

import lombok.Data;
import java.util.List;

@Data
public class MealIngredientUpdateRequest {
    private String mealName;
    private String scheduledTime;
    private String cookingInstructions;
    private String notes;
    private List<MealItemRequest> items;
}

