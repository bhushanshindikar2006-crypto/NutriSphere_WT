package com.nutrisphere.medical.laboratory;

import com.nutrisphere.common.enums.Gender;
import com.nutrisphere.medical.laboratory.dto.LabFindingDto;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class StructuredLabAnalyzer {

    private static final Pattern RANGE_BETWEEN = Pattern.compile("(\\d+(?:\\.\\d+)?)\\s*[-–to]+\\s*(\\d+(?:\\.\\d+)?)");
    private static final Pattern RANGE_LT = Pattern.compile("(?:<=|<|under|below)\\s*(\\d+(?:\\.\\d+)?)");
    private static final Pattern RANGE_GT = Pattern.compile("(?:>=|>|above|over)\\s*(\\d+(?:\\.\\d+)?)");

    public List<LabFindingDto> analyzeValues(List<LaboratoryValue> values, Gender gender) {
        List<LabFindingDto> findings = new ArrayList<>();
        if (values == null) return findings;

        for (LaboratoryValue val : values) {
            if (!val.isConfirmed()) continue; // Unconfirmed extractions must not affect calculations
            LabFindingDto finding = evaluateSingle(val, gender);
            if (finding != null) {
                findings.add(finding);
            }
        }
        return findings;
    }

    public LabFindingDto evaluateSingle(LaboratoryValue val, Gender gender) {
        if (val == null || val.getParameterName() == null) return null;
        Double measured = val.getNumericValue() != null ? val.getNumericValue() : parseNumeric(val.getValue());
        if (measured == null) return null;

        String pName = val.getParameterName();
        String lower = pName.toLowerCase();

        // Determine reference bounds: explicit on row -> fallback clinical defaults by parameter
        Double low = val.getRefLow();
        Double high = val.getRefHigh();
        String refText = val.getNormalRange();

        if (low == null && high == null && refText != null && !refText.isBlank()) {
            double[] parsed = parseReferenceRange(refText);
            low = Double.isNaN(parsed[0]) ? null : parsed[0];
            high = Double.isNaN(parsed[1]) ? null : parsed[1];
        }

        if (low == null && high == null) {
            ClinicalDefault def = resolveDefaultRange(lower, gender);
            if (def != null) {
                low = def.low;
                high = def.high;
                if (refText == null || refText.isBlank()) refText = def.label;
            }
        }

        String severity = "NORMAL";
        if (low != null && measured < low) {
            severity = isNutrientDeficiencyMarker(lower) ? "DEFICIENCY" : "LOW";
        } else if (high != null && measured > high) {
            severity = measured > high * 1.35 ? "CRITICAL" : "HIGH";
        }

        List<String> nutrients = mapAffectedNutrients(lower);
        String summary = buildSummary(pName, measured, val.getUnit(), refText, severity);

        return LabFindingDto.builder()
            .valueId(val.getId())
            .parameterName(pName)
            .measuredValue(measured)
            .rawValue(val.getValue())
            .unit(val.getUnit() != null ? val.getUnit() : "")
            .referenceRange(refText != null && !refText.isBlank() ? refText : "Clinical Reference")
            .refLow(low)
            .refHigh(high)
            .severity(severity)
            .summary(summary)
            .affectedNutrients(nutrients)
            .build();
    }

    public double[] parseReferenceRange(String rangeText) {
        double low = Double.NaN;
        double high = Double.NaN;
        if (rangeText == null) return new double[]{low, high};
        String clean = rangeText.toLowerCase().replace(",", "").trim();

        Matcher mBetween = RANGE_BETWEEN.matcher(clean);
        if (mBetween.find()) {
            low = Double.parseDouble(mBetween.group(1));
            high = Double.parseDouble(mBetween.group(2));
            return new double[]{low, high};
        }
        Matcher mLt = RANGE_LT.matcher(clean);
        if (mLt.find()) {
            high = Double.parseDouble(mLt.group(1));
            return new double[]{low, high};
        }
        Matcher mGt = RANGE_GT.matcher(clean);
        if (mGt.find()) {
            low = Double.parseDouble(mGt.group(1));
            return new double[]{low, high};
        }
        return new double[]{low, high};
    }

    public Double parseNumeric(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            Matcher m = Pattern.compile("(-?\\d+(?:\\.\\d+)?)").matcher(raw.replace(",", ""));
            if (m.find()) return Double.parseDouble(m.group(1));
        } catch (Exception ignored) {}
        return null;
    }

    private boolean isNutrientDeficiencyMarker(String lower) {
        return lower.contains("vitamin") || lower.contains("b12") || lower.contains("d3") || lower.contains("25-oh")
            || lower.contains("ferritin") || lower.contains("iron") || lower.contains("hemoglobin")
            || lower.contains("folate") || lower.contains("calcium") || lower.contains("zinc");
    }

    private List<String> mapAffectedNutrients(String lower) {
        List<String> list = new ArrayList<>();
        if (lower.contains("vitamin d") || lower.contains("25-oh") || lower.contains("d3")) list.add("Vitamin D");
        if (lower.contains("b12") || lower.contains("cobalamin")) list.add("Vitamin B12");
        if (lower.contains("iron") || lower.contains("ferritin") || lower.contains("hemoglobin")) {
            list.add("Iron");
            list.add("Vitamin C");
        }
        if (lower.contains("folate") || lower.contains("b9")) list.add("Vitamin B9");
        if (lower.contains("calcium")) list.add("Calcium");
        if (lower.contains("potassium")) list.add("Potassium");
        if (lower.contains("sodium")) list.add("Sodium");
        if (lower.contains("glucose") || lower.contains("hba1c")) {
            list.add("Carbohydrates");
            list.add("Dietary Fiber");
        }
        if (lower.contains("cholesterol") || lower.contains("ldl") || lower.contains("triglyceride")) {
            list.add("Saturated Fat");
            list.add("Omega-3");
        }
        if (lower.contains("creatinine")) {
            list.add("Protein");
            list.add("Sodium");
            list.add("Potassium");
        }
        if (lower.contains("tsh")) list.add("Iodine");
        return list;
    }

    private String buildSummary(String name, Double measured, String unit, String ref, String severity) {
        String unitSuffix = unit != null && !unit.isBlank() ? " " + unit : "";
        String refNote = ref != null && !ref.isBlank() ? " (Ref: " + ref + ")" : "";
        return switch (severity) {
            case "DEFICIENCY" -> name + " is deficient at " + measured + unitSuffix + refNote;
            case "LOW" -> name + " is below normal at " + measured + unitSuffix + refNote;
            case "CRITICAL" -> name + " is markedly elevated at " + measured + unitSuffix + refNote;
            case "HIGH" -> name + " is above normal at " + measured + unitSuffix + refNote;
            default -> name + " is within normal limits at " + measured + unitSuffix + refNote;
        };
    }

    private ClinicalDefault resolveDefaultRange(String lower, Gender gender) {
        if (lower.contains("vitamin d") || lower.contains("25-oh") || lower.contains("d3")) {
            return new ClinicalDefault(30.0, 100.0, "30.0 - 100.0 ng/mL");
        }
        if (lower.contains("b12") || lower.contains("cobalamin")) {
            return new ClinicalDefault(250.0, 900.0, "250 - 900 pg/mL");
        }
        if (lower.contains("ferritin")) {
            return new ClinicalDefault(30.0, 200.0, "30 - 200 ng/mL");
        }
        if (lower.contains("hemoglobin") || lower.equals("hb")) {
            boolean male = gender == Gender.MALE;
            return male
                ? new ClinicalDefault(13.0, 17.5, "13.0 - 17.5 g/dL")
                : new ClinicalDefault(12.0, 15.5, "12.0 - 15.5 g/dL");
        }
        if (lower.contains("hba1c")) {
            return new ClinicalDefault(null, 5.6, "< 5.7 %");
        }
        if (lower.contains("glucose") || lower.contains("fbs") || lower.contains("fasting blood sugar")) {
            return new ClinicalDefault(70.0, 99.0, "70 - 99 mg/dL");
        }
        if (lower.contains("ldl")) {
            return new ClinicalDefault(null, 100.0, "< 100 mg/dL");
        }
        if (lower.contains("cholesterol")) {
            return new ClinicalDefault(null, 200.0, "< 200 mg/dL");
        }
        if (lower.contains("triglyceride")) {
            return new ClinicalDefault(null, 150.0, "< 150 mg/dL");
        }
        if (lower.contains("creatinine")) {
            return new ClinicalDefault(0.6, 1.3, "0.6 - 1.3 mg/dL");
        }
        if (lower.contains("potassium")) {
            return new ClinicalDefault(3.5, 5.1, "3.5 - 5.1 mEq/L");
        }
        if (lower.contains("sodium")) {
            return new ClinicalDefault(135.0, 145.0, "135 - 145 mEq/L");
        }
        if (lower.contains("calcium")) {
            return new ClinicalDefault(8.5, 10.5, "8.5 - 10.5 mg/dL");
        }
        if (lower.contains("tsh")) {
            return new ClinicalDefault(0.4, 4.5, "0.4 - 4.5 mIU/L");
        }
        return null;
    }

    private record ClinicalDefault(Double low, Double high, String label) {}
}
