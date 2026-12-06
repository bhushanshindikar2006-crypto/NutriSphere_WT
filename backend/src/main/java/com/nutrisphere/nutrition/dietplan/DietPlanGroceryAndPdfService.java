package com.nutrisphere.nutrition.dietplan;

import com.nutrisphere.nutrition.dietplan.dto.DietPlanMealResponse;
import com.nutrisphere.nutrition.dietplan.dto.DietPlanResponse;
import com.nutrisphere.nutrition.dietplan.dto.MealItemResponse;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.LocalDate;
import java.util.*;

@Service
public class DietPlanGroceryAndPdfService {

    public Map<String, Object> generateGroceryList(DietPlanResponse plan, Integer maxDays) {
        int daysLimit = (maxDays != null && maxDays > 0) ? maxDays : 7;
        List<DietPlanMealResponse> meals = plan.getMeals() != null ? plan.getMeals() : Collections.emptyList();

        // Determine distinct sorted dates up to daysLimit
        Set<LocalDate> includedDates = new TreeSet<>();
        for (DietPlanMealResponse m : meals) {
            if (m.getPlanDate() != null) {
                includedDates.add(m.getPlanDate());
                if (includedDates.size() >= daysLimit) break;
            }
        }

        Map<String, GroceryAccumulator> byItemKey = new LinkedHashMap<>();
        for (DietPlanMealResponse m : meals) {
            if (m.getPlanDate() != null && !includedDates.isEmpty() && !includedDates.contains(m.getPlanDate())) {
                continue;
            }
            if (m.getItems() == null) continue;
            for (MealItemResponse item : m.getItems()) {
                if (item.getIngredients() != null && !item.getIngredients().isEmpty()) {
                    for (MealItemResponse.IngredientDto ing : item.getIngredients()) {
                        addIngredient(byItemKey, ing.getName(),
                            com.nutrisphere.nutrition.food.PortionConversionUtils.parseGroceryGrams(ing.getName(), ing.getQuantity()),
                            ing.getQuantity());
                    }
                } else if (item.getFoodName() != null && !item.getFoodName().isBlank()) {
                    double grams = item.getQuantityG() != null ? item.getQuantityG() : 100.0;
                    addIngredient(byItemKey, item.getFoodName(), grams, null);
                }
            }
        }

        Map<String, List<Map<String, Object>>> categorized = new LinkedHashMap<>();
        List<Map<String, Object>> flat = new ArrayList<>();
        for (GroceryAccumulator acc : byItemKey.values()) {
            String cat = categorize(acc.displayName);
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("name", acc.displayName);
            row.put("category", cat);
            row.put("totalGrams", Math.round(acc.totalGrams * 10.0) / 10.0);
            row.put("occurrences", acc.occurrences);
            row.put("quantityNotes", acc.notes.isEmpty() ? List.of(Math.round(acc.totalGrams) + " g") : new ArrayList<>(acc.notes));
            categorized.computeIfAbsent(cat, k -> new ArrayList<>()).add(row);
            flat.add(row);
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("planId", plan.getId());
        result.put("planTitle", plan.getTitle());
        result.put("planStatus", plan.getStatus() != null ? plan.getStatus().name() : "UNKNOWN");
        result.put("daysCovered", includedDates.size());
        result.put("totalUniqueItems", flat.size());
        result.put("items", flat);
        result.put("byCategory", categorized);
        return result;
    }

    public byte[] exportPlanPdf(DietPlanResponse plan) throws IOException {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PdfWriter writer = new PdfWriter(doc);
            writer.writeHeading("NutriSphere Clinical Diet Plan");
            writer.writeLine("Title: " + safe(plan.getTitle()));
            writer.writeLine("Patient: " + safe(plan.getPatientName())
                + "   |   Status: " + (plan.getStatus() != null ? plan.getStatus().name() : "N/A")
                + "   |   Source: " + (plan.getGenerationSource() != null ? plan.getGenerationSource().name() : "RULE_BASED"));
            writer.writeLine(String.format(Locale.US,
                "Period: %s to %s   |   Targets: %.0f kcal | P %.0fg | C %.0fg | F %.0fg | Fiber %.0fg",
                safe(plan.getStartDate()), safe(plan.getEndDate()),
                nz(plan.getTargetCalories()), nz(plan.getTargetProteinG()),
                nz(plan.getTargetCarbsG()), nz(plan.getTargetFatG()), nz(plan.getTargetFiberG())));
            if (plan.getApprovedByName() != null) {
                writer.writeLine("Clinician Review: " + safe(plan.getApprovedByName()) + " (" + safe(plan.getApprovedByRole()) + ")");
            }
            writer.spacer();

            List<DietPlanMealResponse> meals = plan.getMeals() != null ? plan.getMeals() : Collections.emptyList();
            Map<LocalDate, List<DietPlanMealResponse>> byDate = new TreeMap<>();
            for (DietPlanMealResponse m : meals) {
                LocalDate d = m.getPlanDate() != null ? m.getPlanDate() : LocalDate.now();
                byDate.computeIfAbsent(d, k -> new ArrayList<>()).add(m);
            }

            for (Map.Entry<LocalDate, List<DietPlanMealResponse>> entry : byDate.entrySet()) {
                writer.writeSubheading("Date: " + entry.getKey());
                for (DietPlanMealResponse meal : entry.getValue()) {
                    writer.writeLine("  [" + safe(meal.getMealType()) + " " + safe(meal.getScheduledTime()) + "] "
                        + safe(meal.getMealName())
                        + String.format(Locale.US, " (%.0f kcal, P %.1fg, C %.1fg, F %.1fg)",
                            nz(meal.getTotalCalories()), nz(meal.getTotalProteinG()), nz(meal.getTotalCarbsG()), nz(meal.getTotalFatG())));
                    if (meal.getItems() != null) {
                        for (MealItemResponse item : meal.getItems()) {
                            writer.writeLine(String.format(Locale.US, "     - %s (%.0f g) : %.0f kcal",
                                safe(item.getFoodName()), nz(item.getQuantityG()), nz(item.getCalories())));
                        }
                    }
                }
                writer.spacer();
            }

            writer.close();
            doc.save(out);
            return out.toByteArray();
        }
    }

    private void addIngredient(Map<String, GroceryAccumulator> map, String name, double grams, String rawQty) {
        if (name == null || name.isBlank()) return;
        String key = name.trim().toLowerCase(Locale.ROOT);
        GroceryAccumulator acc = map.computeIfAbsent(key, k -> new GroceryAccumulator(name.trim()));
        acc.totalGrams += Math.max(grams, 0.0);
        acc.occurrences++;
        if (rawQty != null && !rawQty.isBlank() && acc.notes.size() < 4) {
            acc.notes.add(rawQty.trim());
        }
    }

    private double parseLeadingGrams(String qtyText) {
        if (qtyText == null || qtyText.isBlank()) return 50.0;
        String clean = qtyText.toLowerCase(Locale.ROOT).replaceAll(",", "").trim();
        StringBuilder num = new StringBuilder();
        for (int i = 0; i < clean.length(); i++) {
            char c = clean.charAt(i);
            if (Character.isDigit(c) || c == '.') {
                num.append(c);
            } else if (num.length() > 0) {
                break;
            }
        }
        if (num.length() == 0) return 50.0;
        try {
            double val = Double.parseDouble(num.toString());
            if (clean.contains("kg")) return val * 1000.0;
            if (clean.contains("tbsp")) return val * 15.0;
            if (clean.contains("tsp")) return val * 5.0;
            if (clean.contains("cup")) return val * 180.0;
            return val;
        } catch (NumberFormatException e) {
            return 50.0;
        }
    }

    private String categorize(String name) {
        String lower = name.toLowerCase(Locale.ROOT);
        if (lower.matches(".*(rice|wheat|atta|oats|roti|millet|ragi|jowar|bajra|quinoa|dal|lentil|moong|chana|rajma|chickpea|poha|suji|bread).*")) {
            return "Grains, Flours & Pulses";
        }
        if (lower.matches(".*(spinach|palak|broccoli|carrot|tomato|onion|cucumber|apple|banana|berry|berries|orange|papaya|karela|gourd|bhindi|cauliflower|cabbage|vegetable|fruit|salad).*")) {
            return "Vegetables & Fruits";
        }
        if (lower.matches(".*(milk|curd|yogurt|paneer|tofu|egg|chicken|fish|salmon|tuna|mutton|cheese|buttermilk|whey).*")) {
            return "Dairy & Protein";
        }
        if (lower.matches(".*(almond|walnut|flax|chia|pumpkin seed|sesame|peanut|oil|ghee|olive).*")) {
            return "Nuts, Seeds & Oils";
        }
        return "Herbs, Spices & Other";
    }

    private static String safe(Object o) {
        if (o == null) return "";
        return o.toString().replaceAll("[^\\x20-\\x7E]", " ");
    }

    private static double nz(Double d) { return d != null ? d : 0.0; }

    private static class GroceryAccumulator {
        final String displayName;
        double totalGrams = 0.0;
        int occurrences = 0;
        final Set<String> notes = new LinkedHashSet<>();
        GroceryAccumulator(String displayName) { this.displayName = displayName; }
    }

    private static class PdfWriter {
        private final PDDocument doc;
        private PDPageContentStream cs;
        private float y = 755f;

        PdfWriter(PDDocument doc) throws IOException {
            this.doc = doc;
            newPage();
        }

        private void newPage() throws IOException {
            if (cs != null) cs.close();
            PDPage page = new PDPage(PDRectangle.A4);
            doc.addPage(page);
            cs = new PDPageContentStream(doc, page);
            y = 785f;
        }

        private void ensureSpace(float needed) throws IOException {
            if (y - needed < 50f) {
                newPage();
            }
        }

        void writeHeading(String text) throws IOException {
            ensureSpace(26f);
            cs.beginText();
            cs.setFont(PDType1Font.HELVETICA_BOLD, 16);
            cs.newLineAtOffset(42f, y);
            cs.showText(truncate(text, 82));
            cs.endText();
            y -= 24f;
        }

        void writeSubheading(String text) throws IOException {
            ensureSpace(18f);
            cs.beginText();
            cs.setFont(PDType1Font.HELVETICA_BOLD, 11);
            cs.newLineAtOffset(42f, y);
            cs.showText(truncate(text, 92));
            cs.endText();
            y -= 16f;
        }

        void writeLine(String text) throws IOException {
            ensureSpace(14f);
            cs.beginText();
            cs.setFont(PDType1Font.HELVETICA, 9.5f);
            cs.newLineAtOffset(42f, y);
            cs.showText(truncate(text, 102));
            cs.endText();
            y -= 13.5f;
        }

        void spacer() { y -= 6f; }

        void close() throws IOException {
            if (cs != null) cs.close();
        }

        private String truncate(String s, int max) {
            if (s == null) return "";
            return s.length() > max ? s.substring(0, max - 3) + "..." : s;
        }
    }
}
