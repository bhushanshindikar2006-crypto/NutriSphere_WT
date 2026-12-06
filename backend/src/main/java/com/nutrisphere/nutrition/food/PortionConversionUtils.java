package com.nutrisphere.nutrition.food;

import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Single source of truth for parsing quantity strings (including fractions like "1/2" or "1 1/2")
 * and converting household measures into grams using food-specific densities and portion weights.
 * Never assumes every cup = 150g, every piece = 35g, or every liquid ml = 1g.
 */
public final class PortionConversionUtils {

    private static final Pattern MIXED_FRACTION = Pattern.compile("^\\s*(-?\\d+)\\s+(\\d+)\\s*/\\s*(\\d+)(.*)$");
    private static final Pattern FRACTION = Pattern.compile("^\\s*(-?\\d+(?:\\.\\d+)?)\\s*/\\s*(\\d+(?:\\.\\d+)?)(.*)$");
    private static final Pattern LEADING_NUMBER = Pattern.compile("^\\s*(-?\\d+(?:\\.\\d+)?)(.*)$");

    private static final Set<String> WEIGHT_UNITS = Set.of("g", "gm", "gms", "gram", "grams", "kg", "kgs", "kilogram", "kilograms", "mg", "oz", "ounce", "ounces", "lb", "lbs");
    private static final Set<String> VOLUME_UNITS = Set.of("ml", "milliliter", "milliliters", "millilitre", "millilitres", "l", "liter", "liters", "litre", "litres", "tsp", "teaspoon", "teaspoons", "tbsp", "tablespoon", "tablespoons", "cup", "cups", "katori", "katoris", "bowl", "bowls", "glass", "glasses");
    private static final Set<String> COUNT_UNITS = Set.of("pc", "pcs", "piece", "pieces", "slice", "slices", "roti", "rotis", "phulka", "phulkas", "bhakri", "bhakris", "idli", "idlis", "dosa", "dosas", "chilla", "chillas", "thepla", "theplas", "handful", "handfuls", "serving", "servings", "portion", "portions", "clove", "cloves", "nut", "nuts", "half", "halves");

    private PortionConversionUtils() {}

    public static ParsedMeasure parseMeasure(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String trimmed = raw.trim().replace(",", "");
        double qty;
        String rest;

        Matcher mixed = MIXED_FRACTION.matcher(trimmed);
        if (mixed.matches()) {
            double whole = Double.parseDouble(mixed.group(1));
            double num = Double.parseDouble(mixed.group(2));
            double den = Double.parseDouble(mixed.group(3));
            if (den == 0) return null;
            qty = whole < 0 ? whole - (num / den) : whole + (num / den);
            rest = mixed.group(4);
        } else {
            Matcher frac = FRACTION.matcher(trimmed);
            if (frac.matches()) {
                double num = Double.parseDouble(frac.group(1));
                double den = Double.parseDouble(frac.group(2));
                if (den == 0) return null;
                qty = num / den;
                rest = frac.group(3);
            } else {
                Matcher lead = LEADING_NUMBER.matcher(trimmed);
                if (!lead.matches()) {
                    return null;
                }
                qty = Double.parseDouble(lead.group(1));
                rest = lead.group(2);
            }
        }

        // Extract primary alphabetic unit token before parenthetical notes, e.g. "g (cooked)"
        String unitPart = rest == null ? "" : rest.replaceAll("\\(.*?\\)", " ").trim().toLowerCase(Locale.ROOT);
        String unit = "";
        if (!unitPart.isBlank()) {
            String[] tokens = unitPart.split("[\\s.,]+");
            if (tokens.length > 0 && !tokens[0].isBlank()) {
                unit = tokens[0];
            }
        }
        return new ParsedMeasure(qty, unit);
    }

    public static boolean isKnownUnit(String unit) {
        if (unit == null || unit.isBlank()) return true; // bare quantity defaults to g only if context allows
        String u = normalizeUnit(unit);
        return WEIGHT_UNITS.contains(u) || VOLUME_UNITS.contains(u) || COUNT_UNITS.contains(u);
    }

    public static String normalizeUnit(String unit) {
        if (unit == null) return "g";
        return unit.trim().toLowerCase(Locale.ROOT).replaceAll("[^a-z]", "");
    }

    /**
     * Parses an ingredient quantity string (e.g., "1/2 cup cooked palak", "10 ml olive oil", "2 pcs idli") into grams.
     * Returns null if negative, unparseable, unrecognized unit, or missing reliable reference.
     */
    public static Double parseIngredientGrams(String foodName, String qtyStr) {
        ParsedMeasure pm = parseMeasure(qtyStr);
        if (pm == null || pm.quantity() < 0) {
            return null;
        }
        if (pm.quantity() == 0.0) {
            return 0.0;
        }
        String unit = pm.unit().isBlank() ? "g" : normalizeUnit(pm.unit());
        try {
            return toGrams(foodName, pm.quantity(), unit, null, null, false);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    /**
     * Conservative shopping-list gram helper: uses food-specific rules when known, and only falls back
     * to 150g/cup or 50g/unknown purely for aggregate grocery list weights (never nutrition calculation).
     */
    public static double parseGroceryGrams(String foodName, String qtyStr) {
        Double exact = parseIngredientGrams(foodName, qtyStr);
        if (exact != null) return exact;
        ParsedMeasure pm = parseMeasure(qtyStr);
        if (pm == null || pm.quantity() <= 0) return 50.0;
        String u = normalizeUnit(pm.unit());
        if ("cup".equals(u) || "cups".equals(u) || "bowl".equals(u) || "bowls".equals(u)) return pm.quantity() * 150.0;
        if ("tbsp".equals(u)) return pm.quantity() * 15.0;
        if ("tsp".equals(u)) return pm.quantity() * 5.0;
        if ("kg".equals(u)) return pm.quantity() * 1000.0;
        return pm.quantity();
    }

    /**
     * Converts (quantity, unit) to grams using food-specific densities and serving weights.
     * Rejects invalid/unknown units and count measures lacking a known reference when strict=true.
     */
    public static double toGrams(
            String foodName,
            double qty,
            String rawUnit,
            Double dbServingSizeG,
            String dbServingDescription,
            boolean strictCount) {

        if (qty < 0) {
            throw new IllegalArgumentException("Quantity cannot be negative");
        }
        if (qty == 0.0) {
            return 0.0;
        }

        String u = normalizeUnit(rawUnit == null || rawUnit.isBlank() ? "g" : rawUnit);
        String food = foodName != null ? foodName.toLowerCase(Locale.ROOT) : "";

        // 1. Direct weight conversions
        if ("g".equals(u) || "gm".equals(u) || "gms".equals(u) || "gram".equals(u) || "grams".equals(u)) {
            return qty;
        }
        if ("kg".equals(u) || "kgs".equals(u) || "kilogram".equals(u) || "kilograms".equals(u)) {
            return qty * 1000.0;
        }
        if ("mg".equals(u)) {
            return qty / 1000.0;
        }
        if ("oz".equals(u) || "ounce".equals(u) || "ounces".equals(u)) {
            return qty * 28.3495;
        }
        if ("lb".equals(u) || "lbs".equals(u)) {
            return qty * 453.592;
        }

        // 2. Volume / Liquid density-aware conversions (ml / l / glass / tsp / tbsp / cup / bowl / katori)
        double density = liquidDensityGPerMl(food);
        if ("ml".equals(u) || u.startsWith("millilit")) {
            return qty * density;
        }
        if ("l".equals(u) || u.startsWith("liter") || u.startsWith("litre")) {
            return qty * 1000.0 * density;
        }
        if ("tsp".equals(u) || u.startsWith("teaspoon")) {
            return qty * 5.0 * householdSpoonDensity(food);
        }
        if ("tbsp".equals(u) || u.startsWith("tablespoon")) {
            return qty * 15.0 * householdSpoonDensity(food);
        }
        if ("glass".equals(u) || "glasses".equals(u)) {
            return qty * 200.0 * density;
        }
        if ("cup".equals(u) || "cups".equals(u)) {
            return qty * cupWeightGrams(food, dbServingSizeG, dbServingDescription);
        }
        if ("katori".equals(u) || "katoris".equals(u) || "bowl".equals(u) || "bowls".equals(u)) {
            return qty * bowlWeightGrams(food, dbServingSizeG, dbServingDescription);
        }

        // 3. Handful / Serving / Portion / Count measures
        if ("handful".equals(u) || "handfuls".equals(u)) {
            if (food.contains("makhana") || food.contains("foxnut")) return qty * 15.0;
            if (food.contains("greens") || food.contains("spinach") || food.contains("coriander")) return qty * 20.0;
            return qty * 28.0; // standard nut/seed/chana handful
        }
        if ("serving".equals(u) || "servings".equals(u) || "portion".equals(u) || "portions".equals(u)) {
            if (dbServingSizeG != null && dbServingSizeG > 0) {
                return qty * dbServingSizeG;
            }
            throw new IllegalArgumentException("No reference serving size is recorded for '" + foodName + "'. Enter weight in grams.");
        }

        if (COUNT_UNITS.contains(u)) {
            Double pieceGrams = countWeightGrams(food, u, dbServingSizeG, dbServingDescription);
            if (pieceGrams != null && pieceGrams > 0) {
                return qty * pieceGrams;
            }
            if (strictCount) {
                throw new IllegalArgumentException("No per-piece weight reference exists for '" + foodName + "' (" + rawUnit + "). Please enter grams.");
            }
            throw new IllegalArgumentException("Unknown piece reference");
        }

        throw new IllegalArgumentException("Unsupported measurement unit: '" + rawUnit + "'");
    }

    public static double liquidDensityGPerMl(String foodLower) {
        if (foodLower.contains("honey") || foodLower.contains("maple syrup") || foodLower.contains("jaggery syrup")) {
            return 1.42;
        }
        if (foodLower.contains("oil") || foodLower.contains("sunflower") || foodLower.contains("olive")
                || foodLower.contains("mustard oil") || foodLower.contains("groundnut") || foodLower.contains("sesame")) {
            return 0.92;
        }
        if (foodLower.contains("ghee")) {
            return 0.91;
        }
        if (foodLower.contains("milk") || foodLower.contains("doodh") || foodLower.contains("chaas")
                || foodLower.contains("buttermilk") || foodLower.contains("curd") || foodLower.contains("dahi") || foodLower.contains("lassi")) {
            return 1.03;
        }
        return 1.00;
    }

    private static double householdSpoonDensity(String foodLower) {
        if (foodLower.contains("salt") || foodLower.contains("namak") || foodLower.contains("spice")
                || foodLower.contains("turmeric") || foodLower.contains("haldi") || foodLower.contains("cumin")
                || foodLower.contains("jeera") || foodLower.contains("mustard seed") || foodLower.contains("powder")
                || foodLower.contains("flax") || foodLower.contains("chia") || foodLower.contains("seed")) {
            return 0.75; // spices / dry ground seeds: ~3.7g per tsp
        }
        if (foodLower.contains("sugar") || foodLower.contains("jaggery")) {
            return 0.85; // ~4.2g per tsp
        }
        return liquidDensityGPerMl(foodLower);
    }

    private static double cupWeightGrams(String foodLower, Double dbServingSizeG, String dbServingDesc) {
        if (dbServingSizeG != null && dbServingSizeG > 0 && dbServingDesc != null
                && dbServingDesc.toLowerCase(Locale.ROOT).contains("cup")) {
            return dbServingSizeG;
        }
        if ((foodLower.contains("spinach") || foodLower.contains("palak") || foodLower.contains("methi")
                || foodLower.contains("coriander") || foodLower.contains("lettuce") || foodLower.contains("greens"))
                && !foodLower.contains("gravy") && !foodLower.contains("paneer") && !foodLower.contains("cooked") && !foodLower.contains("saag")) {
            return 30.0; // raw leafy greens
        }
        if (foodLower.contains("makhana") || foodLower.contains("foxnut") || foodLower.contains("puffed") || foodLower.contains("murmura")) {
            return 35.0;
        }
        if (foodLower.contains("oats") || (foodLower.contains("poha") && !foodLower.contains("cooked")) || foodLower.contains("muesli")) {
            return 85.0;
        }
        if (foodLower.contains("atta") || foodLower.contains("flour") || foodLower.contains("besan")) {
            return 120.0;
        }
        if (foodLower.contains("salad") || foodLower.contains("kachumber") || foodLower.contains("cucumber")
                || foodLower.contains("tomato") || foodLower.contains("onion") || foodLower.contains("vegetable")) {
            return 100.0;
        }
        if (foodLower.contains("almond") || foodLower.contains("walnut") || foodLower.contains("cashew")
                || foodLower.contains("peanut") || foodLower.contains("nut") || foodLower.contains("chana")) {
            return 140.0;
        }
        if (foodLower.contains("poha") || foodLower.contains("upma") || foodLower.contains("khichdi") || foodLower.contains("dalia")) {
            return 165.0;
        }
        if (foodLower.contains("rice") || foodLower.contains("pulao")) {
            return 185.0;
        }
        if (foodLower.contains("dal") || foodLower.contains("rajma") || foodLower.contains("chole")
                || foodLower.contains("sambhar") || foodLower.contains("sabzi") || foodLower.contains("curry")) {
            return 195.0;
        }
        if (foodLower.contains("oil") || foodLower.contains("ghee") || foodLower.contains("milk")
                || foodLower.contains("doodh") || foodLower.contains("chaas") || foodLower.contains("buttermilk")
                || foodLower.contains("water") || foodLower.contains("curd") || foodLower.contains("dahi") || foodLower.contains("tea") || foodLower.contains("honey")) {
            return 240.0 * liquidDensityGPerMl(foodLower);
        }
        if (dbServingSizeG != null && dbServingSizeG > 0) {
            return dbServingSizeG;
        }
        return 160.0; // standard cooked cup average only after specific checks
    }

    private static double bowlWeightGrams(String foodLower, Double dbServingSizeG, String dbServingDesc) {
        if (dbServingSizeG != null && dbServingSizeG > 0 && dbServingDesc != null
                && (dbServingDesc.toLowerCase(Locale.ROOT).contains("bowl") || dbServingDesc.toLowerCase(Locale.ROOT).contains("katori"))) {
            return dbServingSizeG;
        }
        if (foodLower.contains("makhana") || foodLower.contains("foxnut")) return 30.0;
        if (foodLower.contains("salad") || foodLower.contains("kachumber") || foodLower.contains("bhindi")) return 100.0;
        if (foodLower.contains("baingan")) return 120.0;
        if (dbServingSizeG != null && dbServingSizeG > 0) return dbServingSizeG;
        return 150.0;
    }

    private static Double countWeightGrams(String foodLower, String unit, Double dbServingSizeG, String dbServingDesc) {
        if (dbServingSizeG != null && dbServingSizeG > 0 && dbServingDesc != null) {
            String dLower = dbServingDesc.toLowerCase(Locale.ROOT);
            if (dLower.contains("1 ") && !dLower.contains("100g") && !dLower.contains("cup") && !dLower.contains("bowl") && !dLower.contains("katori")) {
                return dbServingSizeG;
            }
        }
        if (foodLower.contains("almond")) return 1.25;
        if (foodLower.contains("walnut")) return 3.5;
        if (foodLower.contains("cashew")) return 1.6;
        if (foodLower.contains("pistachio")) return 0.7;
        if (foodLower.contains("peanut")) return 0.9;
        if (foodLower.contains("raisin")) return 0.5;
        if (foodLower.contains("date") || foodLower.contains("khajoor")) return 8.0;
        if (foodLower.contains("fig") || foodLower.contains("anjeer")) return 12.0;
        if (foodLower.contains("egg white")) return 33.0;
        if (foodLower.contains("egg")) return 50.0;
        if (foodLower.contains("paneer") && ("pc".equals(unit) || "pcs".equals(unit) || unit.startsWith("piece"))) return 15.0;
        if (foodLower.contains("garlic") && (unit.startsWith("clove") || unit.startsWith("pc"))) return 4.0;
        if (foodLower.contains("chili")) return 5.0;
        if (foodLower.contains("lemon")) return "half".equals(unit) || "halves".equals(unit) ? 25.0 : 50.0;
        if (foodLower.contains("idli") || "idli".equals(unit) || "idlis".equals(unit)) return 45.0;
        if (foodLower.contains("dosa") || "dosa".equals(unit) || "dosas".equals(unit)) return 90.0;
        if (foodLower.contains("uttapam")) return 110.0;
        if (foodLower.contains("thepla") || "thepla".equals(unit) || "theplas".equals(unit)) return 40.0;
        if (foodLower.contains("bhakri") || "bhakri".equals(unit) || "bhakris".equals(unit)) return 45.0;
        if (foodLower.contains("chilla") || "chilla".equals(unit) || "chillas".equals(unit)) return 80.0;
        if (foodLower.contains("phulka") || foodLower.contains("roti") || foodLower.contains("chapati")
                || "roti".equals(unit) || "rotis".equals(unit) || "phulka".equals(unit) || "phulkas".equals(unit)) return 35.0;
        if (foodLower.contains("bread") || unit.startsWith("slice")) return 35.0;
        if (foodLower.contains("banana")) return 115.0;
        if (foodLower.contains("apple")) return 150.0;
        if (foodLower.contains("guava")) return 110.0;
        if (foodLower.contains("orange")) return 130.0;
        if (foodLower.contains("tomato")) return 90.0;
        if (foodLower.contains("onion")) return 85.0;
        if (foodLower.contains("ginger")) return 10.0;
        if (dbServingSizeG != null && dbServingSizeG > 0) return dbServingSizeG;
        return null;
    }

    public record ParsedMeasure(double quantity, String unit) {}
}
