package com.nutrisphere.nutrition.food;

import com.nutrisphere.integrations.ai.AIMealGenerationService.GeneratedIngredient;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Collections;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FoodCompositionServiceTest {

    @Mock
    private FoodRepository foodRepo;

    private FoodCompositionService service;

    @BeforeEach
    void setUp() {
        service = new FoodCompositionService(foodRepo);
    }

    @Test
    void resolveNutrients_UnmatchedFoodNeverFabricatesMacros() {
        when(foodRepo.findTop5ByActiveTrueAndNameContainingIgnoreCase(anyString()))
            .thenReturn(Collections.emptyList());

        FoodCompositionService.ResolvedNutrientProfile profile =
            service.resolveNutrients("Mysterious Exotic Superbowl", 150.0);

        assertTrue(profile.isUnmatched());
        assertNull(profile.getCalories());
        assertNull(profile.getProteinG());
        assertNull(profile.getCarbsG());
        assertNull(profile.getFatG());
        assertNull(profile.getFiberG());
        assertNull(profile.getSodiumMg());
        assertEquals("UNMATCHED_REVIEW", profile.getSource());
        assertNull(profile.getSourceVersion());
    }

    @Test
    void resolveNutrients_FoodItemMissingCaloriesDoesNotInvent100Kcal() {
        FoodItem incomplete = FoodItem.builder()
            .name("Incomplete Herb")
            .caloriesPer100g(null)
            .proteinG(null)
            .carbsG(null)
            .fatG(null)
            .active(true)
            .build();
        incomplete.setId(7L);

        when(foodRepo.findTop5ByActiveTrueAndNameContainingIgnoreCase("incomplete herb"))
            .thenReturn(List.of(incomplete));

        FoodCompositionService.ResolvedNutrientProfile profile =
            service.resolveNutrients("Incomplete Herb", 100.0);

        assertTrue(profile.isUnmatched());
        assertNull(profile.getCalories());
        assertNull(profile.getProteinG());
    }

    @Test
    void resolveNutrientsFromIngredients_SumsMatchedIngredientsAccurately() {
        FoodItem oats = FoodItem.builder()
            .name("Rolled Oats")
            .caloriesPer100g(389.0)
            .proteinG(16.9)
            .carbsG(66.3)
            .fatG(6.9)
            .fiberG(10.6)
            .sodiumMg(2.0)
            .source("IFCT_2017")
            .sourceVersion("IFCT-2017-v1")
            .active(true)
            .build();
        oats.setId(1L);

        FoodItem milk = FoodItem.builder()
            .name("Toned Milk")
            .caloriesPer100g(60.0)
            .proteinG(3.0)
            .carbsG(4.8)
            .fatG(3.0)
            .sodiumMg(50.0)
            .source("IFCT_2017")
            .sourceVersion("IFCT-2017-v1")
            .active(true)
            .build();
        milk.setId(2L);

        when(foodRepo.findTop5ByActiveTrueAndNameContainingIgnoreCase("rolled oats")).thenReturn(List.of(oats));
        when(foodRepo.findTop5ByActiveTrueAndNameContainingIgnoreCase("toned milk")).thenReturn(List.of(milk));

        List<GeneratedIngredient> ingredients = List.of(
            new GeneratedIngredient("Rolled Oats", "50g"),
            new GeneratedIngredient("Toned Milk", "200g")
        );

        FoodCompositionService.ResolvedNutrientProfile sum =
            service.resolveNutrientsFromIngredients("Oats Porridge", ingredients, 250.0);

        assertFalse(sum.isUnmatched());
        assertEquals("IFCT_2017_INGREDIENT_SUM", sum.getSource());
        assertEquals("IFCT-2017-v1", sum.getSourceVersion());
        // 50g oats (194.5 kcal) + 200g milk (120 kcal) = 314.5 kcal
        assertEquals(314.5, sum.getCalories(), 0.2);
        // 8.45g + 6g = 14.45 -> 14.5g protein
        assertEquals(14.5, sum.getProteinG(), 0.2);
    }
}
