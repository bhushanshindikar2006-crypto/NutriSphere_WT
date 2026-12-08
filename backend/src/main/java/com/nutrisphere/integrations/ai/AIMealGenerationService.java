package com.nutrisphere.integrations.ai;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class AIMealGenerationService {

    private final AIProviderClient aiClient;
    private final ObjectMapper objectMapper;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PatientMealContext {
        private Long patientId;
        private int age;
        private String gender;
        private double weightKg;
        private double heightCm;
        private double bmi;
        private String dietaryPreference; // VEGETARIAN, VEGAN, NON_VEGETARIAN, EGGETARIAN, JAIN, PESCATARIAN
        private List<String> allergies;
        private String foodIntolerancesDislikes;
        private List<String> healthConditions;
        private String diabetesType;
        private List<String> labDeficiencies;
        private String currentMedications;
        private String pastSurgeries;
        private String familyMedicalHistory;
        private String regionalFoodPreferences;
        private String foodsLiked;
        private String foodsDisliked;
        private String mealTimings;
        private String mealsPerDay;
        private String sleepRoutine;
        private String workSchedule;
        private String cookingPreferences;
        private String typicalFoodIntake;
        private String clinicalConstraintsSummary;
        private String activityLevel;
        private String healthGoal;
        private double targetCalories;
        private double targetProteinG;
        private double targetCarbsG;
        private double targetFatG;
        private double targetFiberG;
        private List<LocalDate> targetDates;
        private List<String> recentMealNamesHistory; // For non-repetition context
        private List<String> validationFeedback; // Post-generation validator failure feedback for retries
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class GeneratedPlanPayload {
        private String clinicalRationale;
        private List<GeneratedDay> days;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class GeneratedDay {
        private String date; // YYYY-MM-DD
        private String regionalTheme;
        private List<GeneratedMeal> meals;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class GeneratedMeal {
        private String mealType; // EARLY_MORNING, BREAKFAST, MID_MORNING, LUNCH, EVENING_SNACK, DINNER, BEDTIME
        private String mealName;
        private String scheduledTime;
        private String cookingInstructions;
        private Double estimatedCalories;
        private String clinicalSuitabilityExplanation;
        private List<GeneratedItem> items;

        public GeneratedMeal(String mealType, String mealName, String scheduledTime, String cookingInstructions, List<GeneratedItem> items) {
            this.mealType = mealType;
            this.mealName = mealName;
            this.scheduledTime = scheduledTime;
            this.cookingInstructions = cookingInstructions;
            this.items = items;
        }

        public String getMealName() {
            if (mealName == null) return null;
            return mealName.replaceFirst("^(?i)Day\\s*\\d+\\s*([•\\-–—:.]\\s*)?", "").trim();
        }
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class GeneratedItem {
        private String foodName;
        private double quantityG;
        private String servingDescription;
        private String notes;
        private List<GeneratedIngredient> ingredients;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class GeneratedIngredient {
        private String name;
        private String quantity;
    }

    /**
     * Generates a date-based authentic Indian diet plan via LLM using structured JSON output.
     * Batches requests into 5-6 day chunks when handling 30-day plans to avoid response token limits
     * and sequentially enforce 30-day non-repetition history.
     */
    public GeneratedPlanPayload generateMealPlan(PatientMealContext context) {
        List<LocalDate> allDates = context.getTargetDates() != null ? context.getTargetDates() : Collections.emptyList();
        log.info("Generating AI meal plan for {} target dates starting {}", 
            allDates.size(), allDates.isEmpty() ? "N/A" : allDates.get(0));

        if (allDates.size() > 3) {
            int batchSize = 3;
            List<GeneratedDay> accumulatedDays = new ArrayList<>();
            List<String> runningHistory = new ArrayList<>(
                context.getRecentMealNamesHistory() != null ? context.getRecentMealNamesHistory() : Collections.emptyList()
            );
            String primaryRationale = "Personalized 30-day clinical Indian nutrition protocol";

            for (int i = 0; i < allDates.size(); i += batchSize) {
                int end = Math.min(i + batchSize, allDates.size());
                List<LocalDate> batchDates = allDates.subList(i, end);

                PatientMealContext batchCtx = copyContextWithDates(context, batchDates, runningHistory);

                GeneratedPlanPayload batchResult = generateSingleBatch(batchCtx);
                if (batchResult != null && batchResult.getDays() != null) {
                    accumulatedDays.addAll(batchResult.getDays());
                    if (batchResult.getClinicalRationale() != null && !batchResult.getClinicalRationale().isBlank()) {
                        primaryRationale = batchResult.getClinicalRationale();
                    }
                    for (GeneratedDay gd : batchResult.getDays()) {
                        if (gd.getMeals() != null) {
                            for (GeneratedMeal gm : gd.getMeals()) {
                                if (gm.getMealName() != null) {
                                    runningHistory.add(gm.getMealName());
                                }
                            }
                        }
                    }
                }
            }
            return new GeneratedPlanPayload(primaryRationale, accumulatedDays);
        } else {
            return generateSingleBatch(context);
        }
    }

    public PatientMealContext copyContextWithDates(PatientMealContext context, List<LocalDate> dates, List<String> runningHistory) {
        return PatientMealContext.builder()
            .patientId(context.getPatientId())
            .age(context.getAge())
            .gender(context.getGender())
            .weightKg(context.getWeightKg())
            .heightCm(context.getHeightCm())
            .bmi(context.getBmi())
            .dietaryPreference(context.getDietaryPreference())
            .allergies(context.getAllergies())
            .foodIntolerancesDislikes(context.getFoodIntolerancesDislikes())
            .healthConditions(context.getHealthConditions())
            .diabetesType(context.getDiabetesType())
            .labDeficiencies(context.getLabDeficiencies())
            .currentMedications(context.getCurrentMedications())
            .pastSurgeries(context.getPastSurgeries())
            .familyMedicalHistory(context.getFamilyMedicalHistory())
            .regionalFoodPreferences(context.getRegionalFoodPreferences())
            .foodsLiked(context.getFoodsLiked())
            .foodsDisliked(context.getFoodsDisliked())
            .mealTimings(context.getMealTimings())
            .mealsPerDay(context.getMealsPerDay())
            .sleepRoutine(context.getSleepRoutine())
            .workSchedule(context.getWorkSchedule())
            .cookingPreferences(context.getCookingPreferences())
            .typicalFoodIntake(context.getTypicalFoodIntake())
            .clinicalConstraintsSummary(context.getClinicalConstraintsSummary())
            .activityLevel(context.getActivityLevel())
            .healthGoal(context.getHealthGoal())
            .targetCalories(context.getTargetCalories())
            .targetProteinG(context.getTargetProteinG())
            .targetCarbsG(context.getTargetCarbsG())
            .targetFatG(context.getTargetFatG())
            .targetFiberG(context.getTargetFiberG())
            .targetDates(dates)
            .recentMealNamesHistory(runningHistory)
            .validationFeedback(context.getValidationFeedback())
            .build();
    }

    public GeneratedPlanPayload generateSingleBatch(PatientMealContext context) {
        String systemPrompt = buildSystemPrompt();
        String userPrompt = buildUserPrompt(context);

        // Define JSON schema for OpenAI Structured Outputs
        Map<String, Object> schema = buildJsonSchema();

        String rawJson = aiClient.generateStructuredJson(systemPrompt, userPrompt, schema);

        try {
            GeneratedPlanPayload payload = objectMapper.readValue(rawJson, GeneratedPlanPayload.class);
            if (payload == null || payload.getDays() == null || payload.getDays().isEmpty()) {
                throw new AIProviderException("AI provider returned empty days payload");
            }
            log.info("Successfully parsed AI meal plan batch with {} days", payload.getDays().size());
            return payload;
        } catch (Exception e) {
            log.error("Failed to parse structured AI meal generation JSON: {}", e.getMessage(), e);
            throw new AIProviderException("Failed to decode structured meal response from AI provider: " + e.getMessage(), e);
        }
    }

    private String buildSystemPrompt() {
        return """
            You are NutriSphere's Clinical Indian Nutrition AI Engine.
            Your role is to formulate genuinely diverse, culturally authentic Indian therapeutic meal plans for exact calendar dates.
            
            CLINICAL & CULINARY RULES:
            1. AUTHENTIC REGIONAL VARIETY: Rotate between diverse Indian regional cuisines across days:
               - Maharashtrian (Thalipeeth, Poha, Jowar Bhakri, Usal, Pitla)
               - South Indian (Ragi Idli, Uttapam, Drumstick Sambhar, Poriyal, Curd Rice with Tadka)
               - North Indian (Multigrain Phulka, Dal Tadka, Rajma, Palak Paneer, Baingan Bharta)
               - Gujarati (Methi Thepla, Handvo, Gujarati Dal, Steamed Dhokla)
               - Bengali / Eastern (Steamed rice, Macher Jhol if non-veg, Chana Dal, Shukto)
               - Central / Indian Millets (Bajra, Jowar, Ragi, Foxtail millet khichdi)
            2. ROTATE PROTEIN SOURCES & INGREDIENTS:
               - Alternate between whole dals (moong, toor, masoor, chana), legumes (rajma, chole, lobia), sprouts, low-fat paneer, A2 curd, tofu/edamame, and lean meats/eggs/fish if dietary preference allows.
               - DO NOT repeat the same main breakfast, lunch, or dinner on consecutive calendar dates.
            3. STRICT PATIENT ALLERGEN BLOCKING:
               - If patient has an allergy (e.g., NUT, DAIRY, GLUTEN, SOY, EGG, SHELLFISH), NEVER include those allergens or derivative ingredients.
            4. ACCURATE PORTION SIZES:
               - Quantities must be given in real grams (e.g., 150g cooked dal, 70g phulka = 2 pieces, 100g sabzi).
            5. MEAL SESSIONS PER DAY:
               - For every calendar date, formulate a complete daily meal schedule covering all clinically relevant categories in order:
                 1. EARLY_MORNING (06:30 AM): e.g. soaked nuts, digestive herbal infusions, or warm cumin/methi water.
                 2. BREAKFAST (08:30 AM): Wholesome regional breakfast dish with protein/complex carbs (e.g. Moong dal chilla, Ragi idli with sambhar, Poha with boiled sprouts, Vegetable upma).
                 3. MID_MORNING (11:00 AM): Fresh seasonal fruit (papaya, guava, pomegranate) or tender coconut water or roasted makhana.
                 4. LUNCH (01:30 PM): Complete balanced thali (whole grain phulka/rice, protein dal/legume/curry, seasonal vegetable sabzi, and probiotic curd/kachumber).
                 5. EVENING_SNACK (05:00 PM): Light protein snack (e.g. Sprouted moong chaat, roasted chana, green tea with flax seeds).
                 6. DINNER (08:00 PM): Light, easily digestible balanced meal (e.g. Jowar bhakri with dal palak, vegetable khichdi with curd).
                 7. BEDTIME (10:00 PM): Include when clinically appropriate (e.g. warm turmeric milk or spiced almond milk for glycemic/sleep support).
            6. NUTRITIONAL ALIGNMENT:
               - Design portions so the day's meals cumulatively meet the patient's target calories and macronutrients as closely as clinically appropriate.
            7. DISH NAMING:
               - Output authentic dish names directly (e.g. "Haldi & Ginger Warm Herbal Infusion", "Ragi Idli with Vegetable Sambhar").
               - DO NOT include day prefixes such as "Day 1", "Day 2", "Day 11 • " in mealName.
            8. GENUINE RECIPE INGREDIENT BREAKDOWN:
               - For every food item in `items`, you MUST provide its real culinary recipe ingredients in the `ingredients` array.
               - Each ingredient must have `name` (the specific raw ingredient, e.g. "Ragi flour", "Mustard seeds", "Tomato", "Ginger", "Curd", "Ghee") and `quantity` with appropriate measurement unit (e.g. "60g", "150ml", "1 tsp", "2g", "5ml").
               - Provide actual recipe ingredients, not just the dish name. Do not leave `ingredients` empty.
            """;
    }

    private String buildUserPrompt(PatientMealContext ctx) {
        StringBuilder sb = new StringBuilder();
        sb.append("PATIENT CLINICAL & NUTRITIONAL PROFILE:\n");
        sb.append("- Age: ").append(ctx.getAge()).append(" years | Gender: ").append(ctx.getGender()).append("\n");
        sb.append("- Height: ").append(ctx.getHeightCm()).append(" cm | Weight: ").append(ctx.getWeightKg()).append(" kg (BMI: ").append(String.format("%.1f", ctx.getBmi())).append(")\n");
        sb.append("- Dietary Preference: ").append(ctx.getDietaryPreference()).append("\n");
        sb.append("- Allergies (HARD BLOCK): ").append(ctx.getAllergies() != null && !ctx.getAllergies().isEmpty() ? String.join(", ", ctx.getAllergies()) : "None reported").append("\n");
        sb.append("- Food Intolerances / Dislikes: ").append(ctx.getFoodIntolerancesDislikes() != null && !ctx.getFoodIntolerancesDislikes().isBlank() ? ctx.getFoodIntolerancesDislikes() : "None").append("\n");
        sb.append("- Diagnosed Health Conditions: ").append(ctx.getHealthConditions() != null && !ctx.getHealthConditions().isEmpty() ? String.join(", ", ctx.getHealthConditions()) : "None").append("\n");
        if (ctx.getDiabetesType() != null && !ctx.getDiabetesType().isBlank()) {
            sb.append("- Diabetes Type: ").append(ctx.getDiabetesType()).append("\n");
        }
        sb.append("- Confirmed Blood Laboratory Findings / Deficiencies: ").append(ctx.getLabDeficiencies() != null && !ctx.getLabDeficiencies().isEmpty() ? String.join(", ", ctx.getLabDeficiencies()) : "None").append("\n");
        sb.append("- Current Medications: ").append(ctx.getCurrentMedications() != null && !ctx.getCurrentMedications().isBlank() ? ctx.getCurrentMedications() : "None").append("\n");
        if (ctx.getRegionalFoodPreferences() != null && !ctx.getRegionalFoodPreferences().isBlank()) {
            sb.append("- Regional Cuisine Preferences: ").append(ctx.getRegionalFoodPreferences()).append("\n");
        }
        if (ctx.getFoodsLiked() != null && !ctx.getFoodsLiked().isBlank()) {
            sb.append("- Foods Liked: ").append(ctx.getFoodsLiked()).append("\n");
        }
        if (ctx.getFoodsDisliked() != null && !ctx.getFoodsDisliked().isBlank()) {
            sb.append("- Foods Disliked (Avoid): ").append(ctx.getFoodsDisliked()).append("\n");
        }
        if (ctx.getMealTimings() != null && !ctx.getMealTimings().isBlank()) {
            sb.append("- Daily Meal Timings & Schedule: ").append(ctx.getMealTimings()).append(" | ").append(ctx.getWorkSchedule() != null ? ctx.getWorkSchedule() : "").append("\n");
        }
        if (ctx.getCookingPreferences() != null && !ctx.getCookingPreferences().isBlank()) {
            sb.append("- Cooking Preferences: ").append(ctx.getCookingPreferences()).append("\n");
        }
        if (ctx.getClinicalConstraintsSummary() != null && !ctx.getClinicalConstraintsSummary().isBlank()) {
            sb.append("- Clinical Constraints (Unified Assessment): ").append(ctx.getClinicalConstraintsSummary()).append("\n");
        }
        sb.append("- Physical Activity: ").append(ctx.getActivityLevel()).append(" | Health Goal: ").append(ctx.getHealthGoal()).append("\n");
        sb.append("\nDAILY NUTRITIONAL TARGETS:\n");
        sb.append("- Daily Energy: ").append(Math.round(ctx.getTargetCalories())).append(" kcal\n");
        sb.append("- Protein: ").append(Math.round(ctx.getTargetProteinG())).append(" g | Carbs: ").append(Math.round(ctx.getTargetCarbsG())).append(" g | Fat: ").append(Math.round(ctx.getTargetFatG())).append(" g | Fiber: ").append(Math.round(ctx.getTargetFiberG())).append(" g\n");

        if (ctx.getRecentMealNamesHistory() != null && !ctx.getRecentMealNamesHistory().isEmpty()) {
            sb.append("\nPREVIOUSLY SCHEDULED DISHES (DO NOT REPEAT THESE TO ENSURE COMPLETE 30-DAY VARIETY):\n");
            int size = ctx.getRecentMealNamesHistory().size();
            int start = Math.max(0, size - 70);
            for (int i = start; i < size; i++) {
                sb.append("  * ").append(ctx.getRecentMealNamesHistory().get(i)).append("\n");
            }
        }

        if (ctx.getValidationFeedback() != null && !ctx.getValidationFeedback().isEmpty()) {
            sb.append("\nPREVIOUS ATTEMPT FAILED CLINICAL VALIDATION — FIX ALL VIOLATIONS BELOW:\n");
            for (String v : ctx.getValidationFeedback()) {
                sb.append("  - ").append(v).append("\n");
            }
        }

        sb.append("\nREQUIRED CALENDAR DATES TO GENERATE (").append(ctx.getTargetDates().size()).append(" dates):\n");
        for (LocalDate d : ctx.getTargetDates()) {
            sb.append("- ").append(d.toString()).append(" (").append(d.getDayOfWeek().name()).append(")\n");
        }

        sb.append("\nPlease output the JSON object matching the requested schema. Provide genuine Indian regional variety across each date.");
        return sb.toString();
    }

    private Map<String, Object> buildJsonSchema() {
        return Map.of(
            "name", "IndianDietPlanResponse",
            "strict", true,
            "schema", Map.of(
                "type", "object",
                "properties", Map.of(
                    "clinicalRationale", Map.of("type", "string", "description", "Summary of clinical adaptations for this patient"),
                    "days", Map.of(
                        "type", "array",
                        "items", Map.of(
                            "type", "object",
                            "properties", Map.of(
                                "date", Map.of("type", "string", "description", "Date in YYYY-MM-DD format"),
                                "regionalTheme", Map.of("type", "string", "description", "Theme or cuisine style for the day"),
                                "meals", Map.of(
                                    "type", "array",
                                    "items", Map.of(
                                        "type", "object",
                                        "properties", Map.of(
                                            "mealType", Map.of("type", "string", "enum", List.of("EARLY_MORNING", "BREAKFAST", "MID_MORNING", "LUNCH", "EVENING_SNACK", "DINNER", "BEDTIME")),
                                            "mealName", Map.of("type", "string"),
                                            "scheduledTime", Map.of("type", "string"),
                                            "cookingInstructions", Map.of("type", "string"),
                                            "estimatedCalories", Map.of("type", "number"),
                                            "clinicalSuitabilityExplanation", Map.of("type", "string"),
                                            "items", Map.of(
                                                "type", "array",
                                                "items", Map.of(
                                                    "type", "object",
                                                    "properties", Map.of(
                                                        "foodName", Map.of("type", "string"),
                                                        "quantityG", Map.of("type", "number"),
                                                        "servingDescription", Map.of("type", "string"),
                                                        "notes", Map.of("type", "string"),
                                                        "ingredients", Map.of(
                                                            "type", "array",
                                                            "description", "List of recipe ingredients with exact quantities and units",
                                                            "items", Map.of(
                                                                "type", "object",
                                                                "properties", Map.of(
                                                                    "name", Map.of("type", "string", "description", "Ingredient name"),
                                                                    "quantity", Map.of("type", "string", "description", "Exact quantity with unit (e.g. 60g, 150ml, 1 tsp)")
                                                                ),
                                                                "required", List.of("name", "quantity"),
                                                                "additionalProperties", false
                                                            )
                                                        )
                                                    ),
                                                    "required", List.of("foodName", "quantityG", "servingDescription", "notes", "ingredients"),
                                                    "additionalProperties", false
                                                )
                                            )
                                        ),
                                        "required", List.of("mealType", "mealName", "scheduledTime", "cookingInstructions", "estimatedCalories", "clinicalSuitabilityExplanation", "items"),
                                        "additionalProperties", false
                                    )
                                )
                            ),
                            "required", List.of("date", "regionalTheme", "meals"),
                            "additionalProperties", false
                        )
                    )
                ),
                "required", List.of("clinicalRationale", "days"),
                "additionalProperties", false
            )
        );
    }
}

