package com.nutrisphere.medical.laboratory.extraction;

import org.springframework.stereotype.Component;

import java.util.Locale;

@Component
public class LabUnitNormalizer {

    public record NormalizationResult(double value, String unit, boolean converted, String note) {}

    public NormalizationResult normalize(String canonicalName, double rawValue, String rawUnit) {
        if (rawUnit == null || rawUnit.isBlank()) {
            return new NormalizationResult(round2(rawValue), "", false, null);
        }

        String name = canonicalName != null ? canonicalName.toLowerCase(Locale.ROOT) : "";
        String unitClean = cleanUnit(rawUnit);

        if (name.contains("glucose") || name.contains("sugar")) {
            if ("mmol/l".equalsIgnoreCase(unitClean)) {
                return new NormalizationResult(round2(rawValue * 18.016), "mg/dL", true, "Converted mmol/L to mg/dL (*18.016)");
            }
            return new NormalizationResult(round2(rawValue), "mg/dL", false, null);
        }

        if (name.contains("cholesterol") || name.contains("ldl") || name.contains("hdl") || name.contains("vldl")) {
            if ("mmol/l".equalsIgnoreCase(unitClean)) {
                return new NormalizationResult(round2(rawValue * 38.67), "mg/dL", true, "Converted mmol/L to mg/dL (*38.67)");
            }
            return new NormalizationResult(round2(rawValue), "mg/dL", false, null);
        }

        if (name.contains("triglyceride")) {
            if ("mmol/l".equalsIgnoreCase(unitClean)) {
                return new NormalizationResult(round2(rawValue * 88.57), "mg/dL", true, "Converted mmol/L to mg/dL (*88.57)");
            }
            return new NormalizationResult(round2(rawValue), "mg/dL", false, null);
        }

        if (name.contains("creatinine")) {
            if ("umol/l".equalsIgnoreCase(unitClean) || "µmol/l".equalsIgnoreCase(unitClean)) {
                return new NormalizationResult(round2(rawValue / 88.4), "mg/dL", true, "Converted umol/L to mg/dL (/88.4)");
            }
            return new NormalizationResult(round2(rawValue), "mg/dL", false, null);
        }

        if (name.contains("hemoglobin") && !name.contains("hba1c")) {
            if ("g/l".equalsIgnoreCase(unitClean)) {
                return new NormalizationResult(round2(rawValue / 10.0), "g/dL", true, "Converted g/L to g/dL (/10)");
            }
            if ("mmol/l".equalsIgnoreCase(unitClean)) {
                return new NormalizationResult(round2(rawValue * 1.611), "g/dL", true, "Converted mmol/L to g/dL (*1.611)");
            }
            return new NormalizationResult(round2(rawValue), "g/dL", false, null);
        }

        if (name.contains("vitamin d")) {
            if ("nmol/l".equalsIgnoreCase(unitClean)) {
                return new NormalizationResult(round2(rawValue / 2.496), "ng/mL", true, "Converted nmol/L to ng/mL (/2.496)");
            }
            return new NormalizationResult(round2(rawValue), "ng/mL", false, null);
        }

        if (name.contains("vitamin b12")) {
            if ("pmol/l".equalsIgnoreCase(unitClean)) {
                return new NormalizationResult(round2(rawValue * 1.3554), "pg/mL", true, "Converted pmol/L to pg/mL (*1.3554)");
            }
            return new NormalizationResult(round2(rawValue), "pg/mL", false, null);
        }

        if (name.contains("serum iron") || (name.equals("iron"))) {
            if ("umol/l".equalsIgnoreCase(unitClean) || "µmol/l".equalsIgnoreCase(unitClean)) {
                return new NormalizationResult(round2(rawValue / 0.1791), "ug/dL", true, "Converted umol/L to ug/dL (/0.1791)");
            }
            return new NormalizationResult(round2(rawValue), canonicalDisplayUnit(rawUnit), false, null);
        }

        if (name.contains("calcium")) {
            if ("mmol/l".equalsIgnoreCase(unitClean)) {
                return new NormalizationResult(round2(rawValue * 4.008), "mg/dL", true, "Converted mmol/L to mg/dL (*4.008)");
            }
            return new NormalizationResult(round2(rawValue), "mg/dL", false, null);
        }

        if (name.contains("uric acid")) {
            if ("umol/l".equalsIgnoreCase(unitClean) || "µmol/l".equalsIgnoreCase(unitClean)) {
                return new NormalizationResult(round2(rawValue / 59.48), "mg/dL", true, "Converted umol/L to mg/dL (/59.48)");
            }
            return new NormalizationResult(round2(rawValue), "mg/dL", false, null);
        }

        return new NormalizationResult(round2(rawValue), canonicalDisplayUnit(rawUnit), false, null);
    }

    public String cleanUnit(String rawUnit) {
        if (rawUnit == null) return "";
        return rawUnit.trim()
            .replace("µ", "u")
            .replace("μ", "u")
            .replace("gm/dl", "g/dL")
            .replace("gms/dl", "g/dL")
            .replace("g/dl", "g/dL")
            .replace("mg/dl", "mg/dL")
            .replace("ug/dl", "ug/dL")
            .replace("ng/ml", "ng/mL")
            .replace("pg/ml", "pg/mL")
            .replace("meq/l", "mEq/L")
            .replace("mmol/l", "mmol/L")
            .replace("umol/l", "umol/L")
            .replace("nmol/l", "nmol/L")
            .replace("pmol/l", "pmol/L")
            .replace("uiu/ml", "uIU/mL")
            .replace("iu/l", "IU/L")
            .replace("u/l", "U/L");
    }

    private String canonicalDisplayUnit(String rawUnit) {
        String cleaned = cleanUnit(rawUnit);
        return switch (cleaned.toLowerCase(Locale.ROOT)) {
            case "mg/dl" -> "mg/dL";
            case "g/dl" -> "g/dL";
            case "ug/dl", "mcg/dl" -> "ug/dL";
            case "ng/ml" -> "ng/mL";
            case "pg/ml" -> "pg/mL";
            case "meq/l" -> "mEq/L";
            case "uiu/ml", "miu/l" -> "uIU/mL";
            case "iu/l" -> "IU/L";
            case "u/l" -> "U/L";
            default -> rawUnit.trim();
        };
    }

    private double round2(double val) {
        return Math.round(val * 100.0) / 100.0;
    }
}
