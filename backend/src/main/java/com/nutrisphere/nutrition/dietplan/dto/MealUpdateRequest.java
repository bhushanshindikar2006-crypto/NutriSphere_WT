package com.nutrisphere.nutrition.dietplan.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MealUpdateRequest {
    private String mealName;
    private String scheduledTime;
    private String cookingInstructions;
    private String notes;
    private List<MealItemRequest> items;
}

