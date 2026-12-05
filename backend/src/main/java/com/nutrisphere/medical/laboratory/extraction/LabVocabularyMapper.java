package com.nutrisphere.medical.laboratory.extraction;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nutrisphere.integrations.ai.AIProviderClient;
import com.nutrisphere.integrations.ai.AIProviderConfig;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.util.*;

/**
 * Maps messy lab report parameter names onto a fixed canonical vocabulary.
 * Optional LLM assistance may ONLY map unknown parameter labels to canonical keys in VOCABULARY
 * and NEVER supplies or modifies any numeric measurement or reference bound.
 */
@Component
@Slf4j
public class LabVocabularyMapper {

    public record CanonicalLabTest(
        String canonicalName,
        String defaultUnit,
        String defaultRange,
        List<String> synonyms
    ) {}

    public record VocabularyMatch(
        CanonicalLabTest test,
        double labelConfidence,
        boolean mappedViaAi
    ) {}

    private static final List<CanonicalLabTest> VOCABULARY = List.of(
        new CanonicalLabTest("HbA1c", "%", "< 5.7", List.of("hba1c", "a1c", "glycosylated hemoglobin", "glycated haemoglobin", "glycated hemoglobin", "glycohemoglobin")),
        new CanonicalLabTest("Hemoglobin", "g/dL", "12.0 - 16.0", List.of("hemoglobin", "haemoglobin", "hb", "hgb")),
        new CanonicalLabTest("WBC Count", "cells/uL", "4000 - 11000", List.of("wbc", "total wbc", "white blood cell", "leukocytes", "tlc")),
        new CanonicalLabTest("RBC Count", "M/uL", "4.2 - 5.9", List.of("rbc", "red blood cell", "total rbc")),
        new CanonicalLabTest("Platelets", "K/uL", "150 - 450", List.of("platelet", "platelets", "plt")),
        new CanonicalLabTest("Hematocrit", "%", "36 - 50", List.of("hematocrit", "haematocrit", "hct", "pcv")),
        new CanonicalLabTest("MCV", "fL", "80 - 100", List.of("mcv", "mean corpuscular volume")),
        new CanonicalLabTest("Fasting Blood Glucose", "mg/dL", "70 - 99", List.of("fasting blood glucose", "fasting glucose", "fbs", "fbg", "glucose fasting", "blood sugar fasting")),
        new CanonicalLabTest("Postprandial Blood Glucose", "mg/dL", "< 140", List.of("postprandial glucose", "ppbs", "ppbg", "post meal sugar", "blood sugar pp")),
        new CanonicalLabTest("Random Blood Glucose", "mg/dL", "< 140", List.of("random blood glucose", "rbs", "random blood sugar")),
        new CanonicalLabTest("Total Cholesterol", "mg/dL", "< 200", List.of("total cholesterol", "cholesterol total", "s. cholesterol", "serum cholesterol")),
        new CanonicalLabTest("LDL Cholesterol", "mg/dL", "< 100", List.of("ldl", "ldl cholesterol", "ldl-c", "low density lipoprotein")),
        new CanonicalLabTest("HDL Cholesterol", "mg/dL", "> 40", List.of("hdl", "hdl cholesterol", "hdl-c", "high density lipoprotein")),
        new CanonicalLabTest("Triglycerides", "mg/dL", "< 150", List.of("triglycerides", "triglyceride", "tg", "s. triglycerides")),
        new CanonicalLabTest("Serum Creatinine", "mg/dL", "0.6 - 1.3", List.of("creatinine", "serum creatinine", "s. creatinine", "creat")),
        new CanonicalLabTest("eGFR", "mL/min/1.73m2", "> 90", List.of("egfr", "estimated gfr", "glomerular filtration rate")),
        new CanonicalLabTest("Blood Urea Nitrogen", "mg/dL", "7 - 20", List.of("bun", "blood urea nitrogen", "urea nitrogen")),
        new CanonicalLabTest("Uric Acid", "mg/dL", "3.4 - 7.0", List.of("uric acid", "s. uric acid", "serum uric acid")),
        new CanonicalLabTest("Sodium", "mEq/L", "136 - 145", List.of("sodium", "na+", "serum sodium")),
        new CanonicalLabTest("Potassium", "mEq/L", "3.5 - 5.1", List.of("potassium", "k+", "serum potassium")),
        new CanonicalLabTest("Serum Calcium", "mg/dL", "8.6 - 10.3", List.of("calcium", "serum calcium", "s. calcium")),
        new CanonicalLabTest("ALT (SGPT)", "U/L", "7 - 56", List.of("alt", "sgpt", "alanine aminotransferase")),
        new CanonicalLabTest("AST (SGOT)", "U/L", "8 - 48", List.of("ast", "sgot", "aspartate aminotransferase")),
        new CanonicalLabTest("Total Bilirubin", "mg/dL", "0.1 - 1.2", List.of("total bilirubin", "bilirubin total")),
        new CanonicalLabTest("Serum Albumin", "g/dL", "3.5 - 5.5", List.of("albumin", "serum albumin")),
        new CanonicalLabTest("TSH", "uIU/mL", "0.4 - 4.0", List.of("tsh", "thyroid stimulating hormone")),
        new CanonicalLabTest("Vitamin D (25-OH)", "ng/mL", "30 - 100", List.of("vitamin d", "25-hydroxy", "25(oh)", "25 oh vitamin d", "vit d3", "cholecalciferol")),
        new CanonicalLabTest("Vitamin B12", "pg/mL", "200 - 900", List.of("vitamin b12", "b12", "cobalamin", "cyanocobalamin")),
        new CanonicalLabTest("Serum Ferritin", "ng/mL", "30 - 200", List.of("ferritin", "serum ferritin", "s. ferritin")),
        new CanonicalLabTest("Serum Iron", "ug/dL", "60 - 170", List.of("serum iron", "s. iron", "iron")),
        new CanonicalLabTest("Folate", "ng/mL", "4.0 - 20.0", List.of("folate", "folic acid", "vitamin b9")),
        new CanonicalLabTest("Serum Zinc", "ug/dL", "70 - 120", List.of("zinc", "serum zinc")),
        new CanonicalLabTest("Serum Magnesium", "mg/dL", "1.7 - 2.2", List.of("magnesium", "serum magnesium"))
    );

    private static final Map<String, CanonicalLabTest> BY_CANONICAL_LOWER = new LinkedHashMap<>();

    static {
        for (CanonicalLabTest test : VOCABULARY) {
            BY_CANONICAL_LOWER.put(test.canonicalName().toLowerCase(Locale.ROOT), test);
        }
    }

    private final AIProviderConfig aiConfig;
    private final AIProviderClient aiClient;
    private final ObjectMapper objectMapper;

    public LabVocabularyMapper() {
        this(null, null, new ObjectMapper());
    }

    @Autowired
    public LabVocabularyMapper(
            @Autowired(required = false) AIProviderConfig aiConfig,
            @Autowired(required = false) AIProviderClient aiClient,
            ObjectMapper objectMapper) {
        this.aiConfig = aiConfig;
        this.aiClient = aiClient;
        this.objectMapper = objectMapper != null ? objectMapper : new ObjectMapper();
    }

    public List<String> getFixedVocabularyNames() {
        return VOCABULARY.stream().map(CanonicalLabTest::canonicalName).toList();
    }

    public Optional<VocabularyMatch> mapLabel(String rawLabel) {
        if (rawLabel == null || rawLabel.isBlank()) {
            return Optional.empty();
        }
        String norm = normalizeText(rawLabel);

        // Exact canonical match
        for (CanonicalLabTest test : VOCABULARY) {
            if (normalizeText(test.canonicalName()).equals(norm)) {
                return Optional.of(new VocabularyMatch(test, 0.98, false));
            }
        }

        // Longest synonym match first to avoid "iron" colliding prematurely when more specific exists
        CanonicalLabTest best = null;
        int bestLen = 0;
        boolean exactSynonym = false;

        for (CanonicalLabTest test : VOCABULARY) {
            for (String syn : test.synonyms()) {
                String synNorm = normalizeText(syn);
                if (norm.equals(synNorm)) {
                    return Optional.of(new VocabularyMatch(test, 0.95, false));
                }
                if (synNorm.length() >= 3 && (norm.contains(synNorm) || containsWord(norm, synNorm))) {
                    if (synNorm.length() > bestLen) {
                        best = test;
                        bestLen = synNorm.length();
                        exactSynonym = containsWord(norm, synNorm);
                    }
                }
            }
        }

        if (best != null) {
            return Optional.of(new VocabularyMatch(best, exactSynonym ? 0.90 : 0.78, false));
        }
        return Optional.empty();
    }

    /**
     * Optional AI label-only disambiguation for unmapped parameter labels.
     * Returns canonical keys ONLY if they exist verbatim in the fixed vocabulary.
     * Strictly prohibits sending or returning numbers.
     */
    public Map<String, CanonicalLabTest> mapUnknownLabelsWithAiIfEnabled(List<String> unknownLabels) {
        Map<String, CanonicalLabTest> resolved = new LinkedHashMap<>();
        if (unknownLabels == null || unknownLabels.isEmpty()) {
            return resolved;
        }
        if (aiConfig == null || aiClient == null || !aiConfig.isConfiguredAndEnabled()) {
            return resolved;
        }

        try {
            String vocabList = String.join(", ", getFixedVocabularyNames());
            String systemPrompt = "You are a medical laboratory test name normalizer. "
                + "Map each input test label ONLY to one exact canonical name from the allowed vocabulary list, or null if no match. "
                + "Return ONLY a JSON object mapping input string -> canonical vocabulary string or null. Never include numbers or values.";
            String userPrompt = "Allowed vocabulary: [" + vocabList + "]\nLabels to normalize: "
                + objectMapper.writeValueAsString(unknownLabels);

            String rawJson = aiClient.generateStructuredJson(systemPrompt, userPrompt, null);
            Map<String, String> parsed = objectMapper.readValue(rawJson, new TypeReference<>() {});
            for (String label : unknownLabels) {
                String mappedName = parsed.get(label);
                if (mappedName != null) {
                    CanonicalLabTest hit = BY_CANONICAL_LOWER.get(mappedName.trim().toLowerCase(Locale.ROOT));
                    if (hit != null) {
                        resolved.put(label, hit);
                    }
                }
            }
        } catch (Exception e) {
            log.debug("AI vocabulary label normalization skipped cleanly: {}", e.getMessage());
        }
        return resolved;
    }

    private String normalizeText(String s) {
        return s.toLowerCase(Locale.ROOT)
            .replaceAll("[\\(\\)\\[\\]:,._-]", " ")
            .replaceAll("\\s+", " ")
            .trim();
    }

    private boolean containsWord(String text, String word) {
        return (" " + text + " ").contains(" " + word + " ");
    }
}
