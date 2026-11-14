package com.nutrisphere.nutrition.safety;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nutrisphere.exception.BadRequestException;
import com.nutrisphere.hotel.menu.HotelMeal;
import jakarta.annotation.PostConstruct;
import lombok.Getter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.InputStream;
import java.util.*;
import java.util.regex.Pattern;

@Service
@Slf4j
public class AllergenSafetyService {

    private final ObjectMapper objectMapper = new ObjectMapper();

    public record AllergenDefinition(
            String id,
            String displayName,
            Set<String> userTerms,
            Set<String> dishKeywords
    ) {}

    @Getter
    public static class AllergyParseResult {
        private final Set<String> allergenIds = new LinkedHashSet<>();
        private final List<String> unparseableTokens = new ArrayList<>();
        private final String rawInput;

        public AllergyParseResult(String rawInput) {
            this.rawInput = rawInput;
        }

        public boolean hasUnparseable() {
            return !unparseableTokens.isEmpty();
        }

        public boolean hasAllergies() {
            return !allergenIds.isEmpty();
        }
    }

    private final Map<String, AllergenDefinition> allergenMap = new LinkedHashMap<>();

    @PostConstruct
    public void init() {
        try {
            ClassPathResource resource = new ClassPathResource("allergens_mapping.json");
            try (InputStream is = resource.getInputStream()) {
                JsonNode root = objectMapper.readTree(is);
                JsonNode categories = root.path("categories");
                if (categories.isArray()) {
                    for (JsonNode cat : categories) {
                        String id = cat.path("id").asText().toUpperCase(Locale.ROOT);
                        String displayName = cat.path("displayName").asText();

                        Set<String> userTerms = new HashSet<>();
                        for (JsonNode term : cat.path("userTerms")) {
                            userTerms.add(term.asText().toLowerCase(Locale.ROOT).trim());
                        }

                        Set<String> dishKeywords = new HashSet<>();
                        for (JsonNode kw : cat.path("dishIngredientKeywords")) {
                            dishKeywords.add(kw.asText().toLowerCase(Locale.ROOT).trim());
                        }

                        allergenMap.put(id, new AllergenDefinition(id, displayName, userTerms, dishKeywords));
                    }
                }
            }
            log.info("Initialized AllergenSafetyService with {} allergen categories", allergenMap.size());
        } catch (Exception e) {
            log.error("Failed to load allergens_mapping.json; falling back to programmatic defaults", e);
            loadFallbackDefinitions();
        }
    }

    private void loadFallbackDefinitions() {
        allergenMap.put("NUT", new AllergenDefinition("NUT", "Tree Nuts & Peanuts",
                Set.of("nut", "nuts", "peanut", "peanuts", "almond", "badam", "cashew", "kaju", "walnut", "akhrot", "pistachio", "pista"),
                Set.of("almond", "badam", "cashew", "kaju", "walnut", "akhrot", "peanut", "pista", "pistachio", "kahwa")));
        allergenMap.put("DAIRY", new AllergenDefinition("DAIRY", "Milk & Dairy",
                Set.of("dairy", "milk", "lactose", "dahi", "curd", "paneer", "ghee", "butter", "makhan", "chaas", "buttermilk", "raita"),
                Set.of("milk", "dahi", "curd", "paneer", "ghee", "butter", "chaas", "buttermilk", "raita", "cheese", "cow milk")));
        allergenMap.put("GLUTEN", new AllergenDefinition("GLUTEN", "Gluten & Wheat",
                Set.of("gluten", "wheat", "atta", "gehu", "roti", "paratha", "phulka", "maida", "suji", "rava", "semolina", "dalia", "seviyan"),
                Set.of("wheat", "atta", "roti", "rotis", "paratha", "parathas", "phulka", "phulkas", "thepla", "dalia", "rava", "semolina", "seviyan", "vermicelli", "toast", "thalipeeth")));
    }

    /**
     * Parses patient allergy strings into structured allergen categories.
     * Any unrecognized token is recorded as unparseable so the system can fail safe.
     */
    public AllergyParseResult parsePatientAllergies(String allergiesStr) {
        AllergyParseResult result = new AllergyParseResult(allergiesStr);
        if (allergiesStr == null || allergiesStr.isBlank()) {
            return result;
        }

        String[] rawTokens = allergiesStr.split("[,;\\n]+|\\band\\b|&");
        for (String raw : rawTokens) {
            String token = normalizeToken(raw);
            if (token.isEmpty() || isNegation(token)) {
                continue;
            }

            boolean matched = false;
            for (AllergenDefinition def : allergenMap.values()) {
                if (matchesAllergen(token, def.userTerms())) {
                    result.getAllergenIds().add(def.id());
                    matched = true;
                }
            }

            if (!matched) {
                result.getUnparseableTokens().add(raw.trim());
            }
        }
        return result;
    }

    private String normalizeToken(String token) {
        if (token == null) return "";
        return token.toLowerCase(Locale.ROOT)
                .replaceAll("(?i)\\b(allergy|allergic|intolerance|intolerant|sensitive|sensitivity|severe|mild|moderate)\\b", "")
                .replaceAll("[^a-z0-9\\s-]", " ")
                .replaceAll("\\s+", " ")
                .trim();
    }

    private boolean isNegation(String token) {
        return token.equals("no") || token.equals("none") || token.equals("nil") ||
                token.equals("n a") || token.equals("na") || token.equals("no allergies");
    }

    private boolean matchesAllergen(String token, Set<String> userTerms) {
        if (userTerms.contains(token)) return true;
        for (String term : userTerms) {
            if (Pattern.compile("\\b" + Pattern.quote(term) + "\\b").matcher(token).find()) {
                return true;
            }
        }
        return false;
    }

    /**
     * Identifies allergens contained in a dish by inspecting its name, notes, and ingredients.
     */
    public Set<String> identifyDishAllergens(String dishName, String ingredientsOrNotes) {
        Set<String> detected = new LinkedHashSet<>();
        String text = ((dishName != null ? dishName : "") + " " + (ingredientsOrNotes != null ? ingredientsOrNotes : "")).toLowerCase(Locale.ROOT);

        for (AllergenDefinition def : allergenMap.values()) {
            for (String kw : def.dishKeywords()) {
                if (Pattern.compile("\\b" + Pattern.quote(kw) + "\\b").matcher(text).find()) {
                    detected.add(def.id());
                    break;
                }
            }
        }
        return detected;
    }

    /**
     * Checks if a dish is safe for a given set of patient allergen IDs.
     */
    public boolean isDishSafe(String dishName, String ingredientsOrNotes, Set<String> patientAllergenIds) {
        if (patientAllergenIds == null || patientAllergenIds.isEmpty()) {
            return true;
        }
        Set<String> dishAllergens = identifyDishAllergens(dishName, ingredientsOrNotes);
        return Collections.disjoint(dishAllergens, patientAllergenIds);
    }

    /**
     * Validates a dish against a patient's allergy string.
     * Fails safe: throws BadRequestException if allergy text is unparseable or dish contains allergen.
     */
    public void validateDishAgainstPatientAllergies(String dishName, String ingredientsOrNotes, String patientAllergiesStr) {
        if (patientAllergiesStr == null || patientAllergiesStr.isBlank()) {
            return;
        }

        AllergyParseResult parseResult = parsePatientAllergies(patientAllergiesStr);
        if (parseResult.hasUnparseable()) {
            throw new BadRequestException("Allergy review required: patient has unverified or unparseable allergy records (" +
                    String.join(", ", parseResult.getUnparseableTokens()) + "). Action blocked until reviewed by a certified clinical dietitian.");
        }

        Set<String> dishAllergens = identifyDishAllergens(dishName, ingredientsOrNotes);
        Set<String> conflicts = new LinkedHashSet<>(dishAllergens);
        conflicts.retainAll(parseResult.getAllergenIds());

        if (!conflicts.isEmpty()) {
            List<String> conflictNames = conflicts.stream()
                    .map(id -> allergenMap.containsKey(id) ? allergenMap.get(id).displayName() : id)
                    .toList();
            throw new BadRequestException("Safety conflict: Food '" + dishName + "' contains allergens (" +
                    String.join(", ", conflictNames) + ") conflicting with recorded patient allergy.");
        }
    }

    /**
     * Validates a hotel meal against a patient's allergy string.
     */
    public void validateHotelMealAgainstPatientAllergies(HotelMeal meal, String patientAllergiesStr) {
        if (meal == null || patientAllergiesStr == null || patientAllergiesStr.isBlank()) {
            return;
        }

        AllergyParseResult parseResult = parsePatientAllergies(patientAllergiesStr);
        if (parseResult.hasUnparseable()) {
            throw new BadRequestException("Order blocked: patient has unverified allergy records (" +
                    String.join(", ", parseResult.getUnparseableTokens()) + ") requiring clinical dietitian review before ordering.");
        }

        String combinedText = (meal.getName() != null ? meal.getName() : "") + " " +
                (meal.getDescription() != null ? meal.getDescription() : "") + " " +
                (meal.getAllergens() != null ? meal.getAllergens() : "");

        Set<String> mealAllergens = identifyDishAllergens(meal.getName(), combinedText);

        // Also check declared allergen field from HotelMeal
        if (meal.getAllergens() != null && !meal.getAllergens().isBlank()) {
            AllergyParseResult declared = parsePatientAllergies(meal.getAllergens());
            mealAllergens.addAll(declared.getAllergenIds());
        }

        Set<String> conflicts = new LinkedHashSet<>(mealAllergens);
        conflicts.retainAll(parseResult.getAllergenIds());

        if (!conflicts.isEmpty()) {
            List<String> conflictNames = conflicts.stream()
                    .map(id -> allergenMap.containsKey(id) ? allergenMap.get(id).displayName() : id)
                    .toList();
            throw new BadRequestException("Selected meal conflicts with a recorded patient allergy: " +
                    String.join(", ", conflictNames));
        }
    }
}

