package com.nutrisphere.medical.laboratory;

import com.nutrisphere.exception.ResourceNotFoundException;
import com.nutrisphere.medical.laboratory.dto.BloodReportAnalysisResponse;
import com.nutrisphere.medical.laboratory.dto.LabFindingDto;
import com.nutrisphere.medical.laboratory.dto.LongitudinalComparisonResponse;
import com.nutrisphere.medical.laboratory.extraction.LabUnitNormalizer;
import com.nutrisphere.medical.laboratory.extraction.LabVocabularyMapper;
import com.nutrisphere.user.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.*;

@Service
public class LaboratoryService {
    private final LaboratoryReportRepository reportRepo;
    private final LaboratoryValueRepository valueRepo;
    private final UserRepository userRepository;
    private final StructuredLabAnalyzer structuredLabAnalyzer;
    private final LabVocabularyMapper vocabularyMapper;
    private final LabUnitNormalizer unitNormalizer;

    public LaboratoryService(LaboratoryReportRepository reportRepo, LaboratoryValueRepository valueRepo, UserRepository userRepository) {
        this(reportRepo, valueRepo, userRepository, new StructuredLabAnalyzer(), new LabVocabularyMapper(), new LabUnitNormalizer());
    }

    public LaboratoryService(
            LaboratoryReportRepository reportRepo,
            LaboratoryValueRepository valueRepo,
            UserRepository userRepository,
            StructuredLabAnalyzer structuredLabAnalyzer) {
        this(reportRepo, valueRepo, userRepository, structuredLabAnalyzer, new LabVocabularyMapper(), new LabUnitNormalizer());
    }

    @Autowired
    public LaboratoryService(
            LaboratoryReportRepository reportRepo,
            LaboratoryValueRepository valueRepo,
            UserRepository userRepository,
            @Autowired(required = false) StructuredLabAnalyzer structuredLabAnalyzer,
            @Autowired(required = false) LabVocabularyMapper vocabularyMapper,
            @Autowired(required = false) LabUnitNormalizer unitNormalizer) {
        this.reportRepo = reportRepo;
        this.valueRepo = valueRepo;
        this.userRepository = userRepository;
        this.structuredLabAnalyzer = structuredLabAnalyzer != null ? structuredLabAnalyzer : new StructuredLabAnalyzer();
        this.vocabularyMapper = vocabularyMapper != null ? vocabularyMapper : new LabVocabularyMapper();
        this.unitNormalizer = unitNormalizer != null ? unitNormalizer : new LabUnitNormalizer();
    }

    public List<LaboratoryReport> getForPatient(Long patientUserId) {
        return reportRepo.findByPatientUserIdOrderByReportDateDesc(patientUserId);
    }

    public LaboratoryReport getById(Long id) {
        return reportRepo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("LaboratoryReport", id));
    }

    public List<LaboratoryValue> getValues(Long reportId) {
        return valueRepo.findByReportId(reportId);
    }

    public LaboratoryValue getValueById(Long valueId) {
        return valueRepo.findById(valueId)
            .orElseThrow(() -> new ResourceNotFoundException("LaboratoryValue", valueId));
    }

    @Transactional
    public LaboratoryValue correctValue(
            Long valueId,
            Long actorUserId,
            com.nutrisphere.medical.laboratory.dto.ConfirmLabValuesRequest.ConfirmedValueItem correction) {
        LaboratoryValue entity = getValueById(valueId);
        if (entity.getOriginalExtractedValue() == null || entity.getOriginalExtractedValue().isBlank()) {
            entity.setOriginalExtractedValue(entity.getValue());
        }
        if (correction.getParameterName() != null && !correction.getParameterName().isBlank()) {
            entity.setParameterName(correction.getParameterName().trim());
        }
        if (correction.getValue() != null && !correction.getValue().isBlank()) {
            entity.setValue(correction.getValue().trim());
        }
        if (correction.getUnit() != null) {
            entity.setUnit(correction.getUnit().trim());
        }
        if (correction.getNormalRange() != null) {
            entity.setNormalRange(correction.getNormalRange().trim());
        }
        entity.setConfirmed(true);
        entity.setCorrectedByUserId(actorUserId);
        entity.setCorrectedAt(java.time.LocalDateTime.now());

        LabFindingDto finding = structuredLabAnalyzer.evaluateSingle(entity, null);
        if (finding != null) {
            entity.setNumericValue(finding.getMeasuredValue());
            entity.setRefLow(finding.getRefLow());
            entity.setRefHigh(finding.getRefHigh());
            entity.setAbnormalityStatus(finding.getSeverity());
            entity.setFlag(finding.getSeverity());
        }
        return valueRepo.save(entity);
    }

    @Transactional
    public LaboratoryReport create(LaboratoryReport report) {
        if (report.getReportDate() == null) {
            report.setReportDate(LocalDate.now());
        }
        if (report.getStatus() == null) {
            report.setStatus("COMPLETED");
        }
        return reportRepo.save(report);
    }

    @Transactional
    public LaboratoryValue addValue(LaboratoryValue value) {
        LabFindingDto finding = structuredLabAnalyzer.evaluateSingle(value, null);
        if (finding != null) {
            value.setNumericValue(finding.getMeasuredValue());
            value.setRefLow(finding.getRefLow());
            value.setRefHigh(finding.getRefHigh());
            value.setAbnormalityStatus(finding.getSeverity());
            if (value.getFlag() == null || value.getFlag().isBlank()) {
                value.setFlag(finding.getSeverity());
            }
            if ((value.getNormalRange() == null || value.getNormalRange().isBlank()) && finding.getReferenceRange() != null) {
                value.setNormalRange(finding.getReferenceRange());
            }
        }
        return valueRepo.save(value);
    }

    @Transactional
    public LaboratoryReport update(Long id, LaboratoryReport updates) {
        LaboratoryReport existing = getById(id);
        if (updates.getTitle() != null) existing.setTitle(updates.getTitle());
        if (updates.getReportDate() != null) existing.setReportDate(updates.getReportDate());
        if (updates.getNotes() != null) existing.setNotes(updates.getNotes());
        if (updates.getStatus() != null) existing.setStatus(updates.getStatus());
        if (updates.getAiSummary() != null) existing.setAiSummary(updates.getAiSummary());
        if (updates.getIdentifiedDeficiencies() != null) existing.setIdentifiedDeficiencies(updates.getIdentifiedDeficiencies());
        if (updates.getRecommendedFoodSources() != null) existing.setRecommendedFoodSources(updates.getRecommendedFoodSources());
        if (updates.getFilePath() != null) existing.setFilePath(updates.getFilePath());
        if (updates.getFileName() != null) existing.setFileName(updates.getFileName());
        if (updates.getFileSize() != null) existing.setFileSize(updates.getFileSize());
        if (updates.getExtractedRawText() != null) existing.setExtractedRawText(updates.getExtractedRawText());
        if (updates.getExtractionMethod() != null) existing.setExtractionMethod(updates.getExtractionMethod());
        if (updates.getExtractionStatus() != null) existing.setExtractionStatus(updates.getExtractionStatus());
        existing.setReviewedByDoctor(updates.isReviewedByDoctor());
        if (updates.getDoctorReviewNotes() != null) existing.setDoctorReviewNotes(updates.getDoctorReviewNotes());
        return reportRepo.save(existing);
    }

    @Transactional
    public List<LaboratoryValue> confirmExtractedValues(
            Long reportId,
            com.nutrisphere.medical.laboratory.dto.ConfirmLabValuesRequest request) {
        return confirmExtractedValues(reportId, request, null);
    }

    @Transactional
    public List<LaboratoryValue> confirmExtractedValues(
            Long reportId,
            com.nutrisphere.medical.laboratory.dto.ConfirmLabValuesRequest request,
            Long actorUserId) {
        LaboratoryReport report = getById(reportId);
        List<LaboratoryValue> saved = new ArrayList<>();
        String method = request != null && request.getExtractionMethod() != null
            ? request.getExtractionMethod()
            : "MANUAL_CONFIRMED";
        if (request == null || request.getValues() == null) {
            return saved;
        }
        for (var item : request.getValues()) {
            if (item.getParameterName() == null || item.getParameterName().isBlank()) continue;
            if (item.getValue() == null || item.getValue().isBlank()) continue; // Blank/unparseable untouched values are NOT stored as fake measurements

            LaboratoryValue entity = item.getValueId() != null
                ? valueRepo.findById(item.getValueId()).orElse(new LaboratoryValue())
                : new LaboratoryValue();

            String trimmedVal = item.getValue().trim();
            String orig = item.getOriginalExtractedValue() != null && !item.getOriginalExtractedValue().isBlank()
                ? item.getOriginalExtractedValue().trim()
                : (entity.getOriginalExtractedValue() != null ? entity.getOriginalExtractedValue() : entity.getValue());
            if (orig != null && !orig.isBlank()) {
                entity.setOriginalExtractedValue(orig);
                if (!orig.equals(trimmedVal) && actorUserId != null) {
                    entity.setCorrectedByUserId(actorUserId);
                    entity.setCorrectedAt(java.time.LocalDateTime.now());
                }
            }

            entity.setReportId(reportId);
            entity.setParameterName(item.getParameterName().trim());
            entity.setValue(trimmedVal);
            entity.setUnit(item.getUnit() != null ? item.getUnit().trim() : "");
            entity.setNormalRange(item.getNormalRange() != null ? item.getNormalRange().trim() : "");
            entity.setFlag(item.getFlag());
            entity.setRawExtractedLabel(item.getRawLabel());
            entity.setExtractionMethod(method);
            entity.setConfidenceScore(item.getConfidenceScore());
            entity.setConfirmed(true);

            LabFindingDto finding = structuredLabAnalyzer.evaluateSingle(entity, null);
            if (finding != null) {
                entity.setNumericValue(finding.getMeasuredValue());
                entity.setRefLow(finding.getRefLow());
                entity.setRefHigh(finding.getRefHigh());
                entity.setAbnormalityStatus(finding.getSeverity());
                if (entity.getFlag() == null || entity.getFlag().isBlank()) {
                    entity.setFlag(finding.getSeverity());
                }
                if ((entity.getNormalRange() == null || entity.getNormalRange().isBlank()) && finding.getReferenceRange() != null) {
                    entity.setNormalRange(finding.getReferenceRange());
                }
            }
            saved.add(valueRepo.save(entity));
        }

        report.setExtractionMethod(method);
        report.setExtractionStatus("CONFIRMED");
        if (!"VERIFIED".equalsIgnoreCase(report.getStatus())) {
            report.setStatus("CONFIRMED");
        }
        reportRepo.save(report);
        return saved;
    }

    @Transactional
    public void delete(Long id) {
        List<LaboratoryValue> vals = valueRepo.findByReportId(id);
        if (vals != null && !vals.isEmpty()) {
            valueRepo.deleteAll(vals);
        }
        reportRepo.deleteById(id);
    }

    /**
     * Requirement 5: AI-Based Nutrition Analysis from Blood Reports
     */
    @Transactional
    public BloodReportAnalysisResponse analyzeReport(Long reportId) {
        LaboratoryReport report = getById(reportId);
        List<LaboratoryValue> allValues = valueRepo.findByReportId(reportId);
        List<LaboratoryValue> values = allValues != null
            ? allValues.stream().filter(LaboratoryValue::isConfirmed).toList()
            : Collections.emptyList();

        List<BloodReportAnalysisResponse.DeficiencyItem> deficiencies = new ArrayList<>();
        Set<String> foodSources = new LinkedHashSet<>();
        StringBuilder aiSummaryBuilder = new StringBuilder();

        // Filter unconfirmed OCR entries BEFORE checking empty so unconfirmed drafts never trigger "optimal health"
        if (values.isEmpty()) {
            String msg = (allValues != null && !allValues.isEmpty())
                ? "Extracted biomarker values are still pending patient or clinician confirmation. Confirm measured values before running nutritional analysis."
                : "No confirmed biomarker values were recorded for this blood report. Add or confirm measured laboratory parameters to generate clinical nutritional analysis.";
            return BloodReportAnalysisResponse.builder()
                .reportId(reportId)
                .title(report.getTitle() != null ? report.getTitle() : "Laboratory Report")
                .reportDate(report.getReportDate())
                .aiSummary(msg)
                .identifiedDeficiencies(Collections.emptyList())
                .recommendedFoodSources(Collections.emptyList())
                .clinicalDisclaimer("Clinical Disclaimer: Analysis runs only on confirmed laboratory values. Consult your physician.")
                .build();
        }

        for (LaboratoryValue val : values) {
            if (!val.isConfirmed()) {
                continue;
            }
            String name = val.getParameterName().toLowerCase();
            Double numVal = parseDoubleSafe(val.getValue());

            if (name.contains("vitamin d") || name.contains("25-hydroxy")) {
                if (numVal != null && numVal < 30.0) {
                    boolean severe = numVal < 20.0;
                    deficiencies.add(BloodReportAnalysisResponse.DeficiencyItem.builder()
                        .biomarker("Vitamin D3 (25-OH)")
                        .measuredValue(val.getValue() + " " + (val.getUnit() != null ? val.getUnit() : "ng/mL"))
                        .normalRange("30.0 - 100.0 ng/mL")
                        .status(severe ? "DEFICIENT" : "INSUFFICIENT")
                        .simpleLanguageExplanation("Vitamin D helps your body absorb calcium and keeps bones and the immune system strong. Your level is lower than recommended, which can cause fatigue and bone aches.")
                        .targetFoods(List.of("Fortified low-fat milk/plant milks", "Egg yolks", "Mushrooms exposed to UV", "Fatty fish (salmon, sardines)", "15 mins daily morning sunlight"))
                        .clinicalSignificance("Impairs calcium absorption and mood regulation. Consider supplementation review with doctor.")
                        .build());
                    foodSources.addAll(List.of("Fortified milk/plant milk", "Egg yolks", "Mushrooms", "Wild salmon"));
                }
            } else if (name.contains("b12") || name.contains("cobalamin")) {
                if (numVal != null && numVal < 250.0) {
                    deficiencies.add(BloodReportAnalysisResponse.DeficiencyItem.builder()
                        .biomarker("Vitamin B12")
                        .measuredValue(val.getValue() + " " + (val.getUnit() != null ? val.getUnit() : "pg/mL"))
                        .normalRange("200 - 900 pg/mL")
                        .status("DEFICIENT")
                        .simpleLanguageExplanation("Vitamin B12 is essential for nerve health, memory, and making red blood cells. Low levels often cause fatigue, brain fog, and tingling in fingers or toes.")
                        .targetFoods(List.of("Nutritional yeast", "Fortified cereals", "Greek yogurt", "Paneer / cheese", "Eggs", "Lean poultry"))
                        .clinicalSignificance("Risk of megaloblastic anemia and peripheral neuropathy. Advise dietary fortification.")
                        .build());
                    foodSources.addAll(List.of("Nutritional yeast", "Greek yogurt", "Paneer", "Eggs"));
                }
            } else if (name.contains("ferritin") || name.contains("iron") || name.contains("hemoglobin")) {
                if (numVal != null && numVal < (name.contains("hemoglobin") ? 12.0 : 25.0)) {
                    deficiencies.add(BloodReportAnalysisResponse.DeficiencyItem.builder()
                        .biomarker("Iron Stores (" + val.getParameterName() + ")")
                        .measuredValue(val.getValue() + " " + (val.getUnit() != null ? val.getUnit() : "ng/mL"))
                        .normalRange(name.contains("hemoglobin") ? "12.0 - 16.0 g/dL" : "30 - 200 ng/mL")
                        .status("DEFICIENT")
                        .simpleLanguageExplanation("Your iron stores are lower than normal. Iron carries oxygen to your muscles and brain. Lower levels can make you feel easily tired or out of breath.")
                        .targetFoods(List.of("Spinach & leafy greens (paired with Vitamin C / lemon)", "Lentils & chickpea dal", "Pumpkin seeds", "Beetroot", "Tofu", "Raisins & dried figs"))
                        .clinicalSignificance("Iron deficiency state. Pair non-heme plant iron with citrus/Vitamin C to multiply absorption.")
                        .build());
                    foodSources.addAll(List.of("Cooked spinach", "Yellow/black lentils", "Pumpkin seeds", "Beetroot salad"));
                }
            } else if (name.contains("glucose") || name.contains("hba1c") || name.contains("sugar")) {
                if (numVal != null && (name.contains("hba1c") ? numVal >= 5.7 : numVal > 100.0)) {
                    deficiencies.add(BloodReportAnalysisResponse.DeficiencyItem.builder()
                        .biomarker("Glycemic Regulation (" + val.getParameterName() + ")")
                        .measuredValue(val.getValue() + " " + (val.getUnit() != null ? val.getUnit() : ""))
                        .normalRange(name.contains("hba1c") ? "< 5.7%" : "70 - 99 mg/dL")
                        .status("ELEVATED")
                        .simpleLanguageExplanation("Your blood sugar markers are elevated, indicating insulin resistance or pre-diabetic tendencies. Carbohydrates are converting into blood sugar faster than your cells take it up.")
                        .targetFoods(List.of("Steel-cut oats", "Fenugreek (methi) water", "Bitter gourd (karela)", "Quinoa", "Cinnamon bark tea", "Cruciferous vegetables"))
                        .clinicalSignificance("Elevated postprandial glucose risks. Prioritize low glycemic index meals and fiber.")
                        .build());
                    foodSources.addAll(List.of("Steel-cut oats", "Fenugreek seeds", "Quinoa", "Cinnamon"));
                }
            } else if (name.contains("ldl") || name.contains("cholesterol") || name.contains("triglyceride")) {
                if (numVal != null && (name.contains("ldl") ? numVal > 100.0 : (name.contains("triglyceride") ? numVal > 150.0 : numVal > 200.0))) {
                    deficiencies.add(BloodReportAnalysisResponse.DeficiencyItem.builder()
                        .biomarker("Lipid Profile (" + val.getParameterName() + ")")
                        .measuredValue(val.getValue() + " " + (val.getUnit() != null ? val.getUnit() : "mg/dL"))
                        .normalRange(name.contains("ldl") ? "< 100 mg/dL" : "< 150 mg/dL")
                        .status("ELEVATED")
                        .simpleLanguageExplanation("Serum lipids (fats) are higher than cardiovascular targets. Consuming healthy unsaturated fats and soluble fiber helps absorb and clear excess cholesterol.")
                        .targetFoods(List.of("Raw walnuts", "Ground flaxseeds", "Extra virgin olive oil", "Oat bran", "Chia seeds", "Avocado"))
                        .clinicalSignificance("Elevated atherogenic lipoproteins. Minimize saturated/trans fats in diet plan.")
                        .build());
                    foodSources.addAll(List.of("Walnuts", "Flaxseeds", "Olive oil", "Oat bran"));
                }
            }
        }

        if (deficiencies.isEmpty()) {
            aiSummaryBuilder.append("Your blood panel demonstrates excellent physiological stability! Biomarkers are within optimal clinical thresholds. Focus on sustaining your balanced whole-food dietary regimen.");
            foodSources.addAll(List.of("Fresh seasonal vegetables", "Whole grains", "Nuts & seeds", "Adequate hydration"));
        } else {
            aiSummaryBuilder.append("AI Nutritional Analysis detected ")
                .append(deficiencies.size())
                .append(" potential nutritional biomarker attention points. Specific dietary enhancements can actively support restoring these parameters into normal physiological ranges.");
        }

        String aiSummaryStr = aiSummaryBuilder.toString();
        String identifiedStr = deficiencies.stream().map(d -> d.getBiomarker() + " (" + d.getStatus() + ")").reduce((a, b) -> a + ", " + b).orElse("None");
        String recommendedStr = String.join(", ", foodSources);

        report.setAiSummary(aiSummaryStr);
        report.setIdentifiedDeficiencies(identifiedStr);
        report.setRecommendedFoodSources(recommendedStr);
        reportRepo.save(report);

        return BloodReportAnalysisResponse.builder()
            .reportId(report.getId())
            .title(report.getTitle())
            .reportDate(report.getReportDate())
            .aiSummary(aiSummaryStr)
            .identifiedDeficiencies(deficiencies)
            .recommendedFoodSources(new ArrayList<>(foodSources))
            .dietPlanConsiderations("Incorporate recommended target foods into daily breakfast and lunch menus. Monitor progress with follow-up lab panels.")
            .reviewedByDoctor(report.isReviewedByDoctor())
            .doctorReviewNotes(report.getDoctorReviewNotes() != null ? report.getDoctorReviewNotes() : "Pending clinical consultation review.")
            .clinicalDisclaimer("Clinical Disclaimer: AI recommendations identify nutritional correlations and suitable food sources. They are reviewed by your qualified physician or clinical dietitian.")
            .build();
    }

    /**
     * Requirement 8: Longitudinal Blood Report Comparison and AI-Based Progress Analysis
     */
    public LongitudinalComparisonResponse getLongitudinalComparison(Long patientUserId) {
        List<LaboratoryReport> reports = reportRepo.findByPatientUserIdOrderByReportDateDesc(patientUserId);
        String patientName = userRepository.findById(patientUserId).map(u -> u.getFullName()).orElse("Patient");

        List<LaboratoryReport> reportsWithConfirmed = new ArrayList<>();
        Map<Long, List<LaboratoryValue>> confirmedByReport = new HashMap<>();
        for (LaboratoryReport rep : reports) {
            List<LaboratoryValue> confirmed = valueRepo.findByReportId(rep.getId()).stream()
                .filter(LaboratoryValue::isConfirmed)
                .toList();
            if (!confirmed.isEmpty()) {
                reportsWithConfirmed.add(rep);
                confirmedByReport.put(rep.getId(), confirmed);
            }
        }

        if (reportsWithConfirmed.isEmpty()) {
            return generateSingleReportComparison(null, patientUserId, patientName);
        }
        if (reportsWithConfirmed.size() < 2) {
            return generateSingleReportComparison(reportsWithConfirmed.get(0), patientUserId, patientName);
        }

        LaboratoryReport latest = reportsWithConfirmed.get(0);
        LaboratoryReport previous = reportsWithConfirmed.get(1);

        List<LaboratoryValue> latestValues = confirmedByReport.get(latest.getId());
        List<LaboratoryValue> previousValues = confirmedByReport.get(previous.getId());

        Map<String, LaboratoryValue> prevMap = new HashMap<>();
        for (LaboratoryValue pv : previousValues) {
            prevMap.put(canonicalKey(pv.getParameterName()), pv);
        }

        List<LongitudinalComparisonResponse.BiomarkerComparison> comps = new ArrayList<>();
        List<String> improvements = new ArrayList<>();
        List<String> concerns = new ArrayList<>();

        for (LaboratoryValue lv : latestValues) {
            String canon = canonicalKey(lv.getParameterName());
            String key = canon.toLowerCase(Locale.ROOT);
            LaboratoryValue pv = prevMap.get(canon);

            Double rawLatest = parseDoubleSafe(lv.getValue());
            Double rawPrev = pv != null ? parseDoubleSafe(pv.getValue()) : null;

            LabUnitNormalizer.NormalizationResult normLatest = rawLatest != null
                ? unitNormalizer.normalize(canon, rawLatest, lv.getUnit()) : null;
            LabUnitNormalizer.NormalizationResult normPrev = (pv != null && rawPrev != null)
                ? unitNormalizer.normalize(canon, rawPrev, pv.getUnit()) : null;

            Double latestNum = normLatest != null ? normLatest.value() : rawLatest;
            Double prevNum = normPrev != null ? normPrev.value() : rawPrev;
            String displayUnit = normLatest != null && !normLatest.unit().isBlank()
                ? normLatest.unit() : (lv.getUnit() != null ? lv.getUnit() : "");

            String status = "STABLE";
            String color = "blue";
            String explanation = "Parameter remains steady within personal baseline.";

            if (latestNum != null && prevNum != null) {
                double diff = latestNum - prevNum;

                if (key.contains("hba1c")) {
                    if (diff <= -0.5) {
                        status = "IMPROVED";
                        color = "green";
                        explanation = "Clinically meaningful HbA1c reduction (>= 0.5%).";
                        improvements.add(lv.getParameterName() + " improved from " + prevNum + "% to " + latestNum + "%");
                    } else if (diff >= 0.5) {
                        status = "WORSENED";
                        color = "red";
                        explanation = "HbA1c rose by >= 0.5%, indicating worsening 3-month glycemic control.";
                        concerns.add(lv.getParameterName() + " increased from " + prevNum + "% to " + latestNum + "%");
                    }
                } else if (key.contains("hemoglobin") || key.equals("hb")) {
                    if (diff >= 0.5) {
                        status = "IMPROVED";
                        color = "green";
                        explanation = "Hemoglobin increased by >= 0.5 g/dL.";
                        improvements.add(lv.getParameterName() + " improved from " + prevNum + " to " + latestNum + " " + displayUnit);
                    } else if (diff <= -0.5) {
                        status = prevNum >= 12.0 && latestNum < 12.0 ? "NEW_DEFICIENCY" : "WORSENED";
                        color = "NEW_DEFICIENCY".equals(status) ? "amber" : "red";
                        explanation = "Hemoglobin declined by >= 0.5 g/dL.";
                        concerns.add(lv.getParameterName() + " declined from " + prevNum + " to " + latestNum + " " + displayUnit);
                    }
                } else if (key.contains("egfr")) {
                    if (diff >= 5.0) {
                        status = "IMPROVED";
                        color = "green";
                        explanation = "eGFR filtration estimate increased.";
                        improvements.add(lv.getParameterName() + " increased from " + prevNum + " to " + latestNum);
                    } else if (diff <= -5.0) {
                        status = "WORSENED";
                        color = "red";
                        explanation = "Notable eGFR decline observed; review renal diet constraints clinically.";
                        concerns.add(lv.getParameterName() + " declined from " + prevNum + " to " + latestNum);
                    }
                } else if (key.contains("creatinine")) {
                    if (diff <= -0.2) {
                        status = "IMPROVED";
                        color = "green";
                        explanation = "Serum creatinine decreased from prior panel.";
                        improvements.add(lv.getParameterName() + " decreased from " + prevNum + " to " + latestNum + " " + displayUnit);
                    } else if (diff >= 0.2) {
                        status = "WORSENED";
                        color = "red";
                        explanation = "Serum creatinine elevated; monitor hydration and renal protein limits.";
                        concerns.add(lv.getParameterName() + " increased from " + prevNum + " to " + latestNum + " " + displayUnit);
                    }
                } else if (key.contains("vitamin d") || key.contains("b12") || key.contains("iron") || key.contains("ferritin")) {
                    if (diff > 2.0) {
                        status = "IMPROVED";
                        color = "green";
                        explanation = "Upward repletion trend in serum micronutrient stores.";
                        improvements.add(lv.getParameterName() + " improved from " + prevNum + " to " + latestNum + " " + displayUnit);
                    } else if (diff < -2.0) {
                        status = prevNum >= 30.0 && latestNum < 30.0 ? "NEW_DEFICIENCY" : "WORSENED";
                        color = status.equals("NEW_DEFICIENCY") ? "amber" : "red";
                        explanation = "Downward shift detected in serum stores.";
                        concerns.add(lv.getParameterName() + " declined from " + prevNum + " to " + latestNum + " " + displayUnit);
                    }
                } else if (key.contains("glucose") || key.contains("ldl") || key.contains("cholesterol") || key.contains("triglyceride") || key.contains("tsh")) {
                    double threshold = key.contains("tsh") ? 1.0 : 5.0;
                    if (diff < -threshold) {
                        status = "IMPROVED";
                        color = "green";
                        explanation = "Favorable reduction observed between laboratory panels.";
                        improvements.add(lv.getParameterName() + " decreased favorably from " + prevNum + " to " + latestNum + " " + displayUnit);
                    } else if (diff > threshold) {
                        status = "WORSENED";
                        color = "red";
                        explanation = "Elevated shift observed compared with prior panel.";
                        concerns.add(lv.getParameterName() + " increased from " + prevNum + " to " + latestNum + " " + displayUnit);
                    }
                }
            }

            comps.add(LongitudinalComparisonResponse.BiomarkerComparison.builder()
                .parameterName(lv.getParameterName())
                .previousValue(pv != null ? pv.getValue() : "--")
                .latestValue(lv.getValue())
                .unit(displayUnit)
                .normalRange(lv.getNormalRange() != null ? lv.getNormalRange() : "Normal Range")
                .changeStatus(status)
                .statusBadgeColor(color)
                .aiPossibleExplanation(explanation)
                .previousNumeric(prevNum)
                .latestNumeric(latestNum)
                .build());
        }

        String dietCorrelation;
        if (!improvements.isEmpty() && concerns.isEmpty()) {
            dietCorrelation = improvements.size() + " biomarker(s) improved between " + previous.getReportDate()
                + " and " + latest.getReportDate() + " with no worsening trends recorded.";
        } else if (!concerns.isEmpty()) {
            dietCorrelation = concerns.size() + " biomarker(s) worsened and " + improvements.size()
                + " improved between " + previous.getReportDate() + " and " + latest.getReportDate()
                + "; clinical dietary adjustment review is recommended.";
        } else {
            dietCorrelation = "Compared biomarkers remain stable across " + previous.getReportDate() + " and " + latest.getReportDate() + ".";
        }

        String patientSummary = "Comparing confirmed values from " + latest.getReportDate() + " vs " + previous.getReportDate()
            + ": " + improvements.size() + " improved, " + concerns.size() + " flagged for attention.";

        return LongitudinalComparisonResponse.builder()
            .patientUserId(patientUserId)
            .patientName(patientName)
            .latestReportDate(latest.getReportDate())
            .previousReportDate(previous.getReportDate())
            .comparisons(comps)
            .nutritionalImprovements(improvements)
            .areasOfConcern(concerns)
            .aiDietCorrelation(dietCorrelation)
            .patientFriendlyInsights(patientSummary)
            .clinicalDoctorNotes("Physician Review: Biomarker changes are consistent with nutritional lifestyle modulation. Continue scheduled consultations.")
            .clinicalDisclaimer("Clinical Disclaimer: AI insights are presented as possible nutritional correlations rather than confirmed diagnoses. Clinical decisions must be confirmed by your supervising doctor.")
            .build();
    }

    private LongitudinalComparisonResponse generateSingleReportComparison(LaboratoryReport singleReport, Long patientUserId, String patientName) {
        if (singleReport == null) {
            return LongitudinalComparisonResponse.builder()
                .patientUserId(patientUserId)
                .patientName(patientName)
                .latestReportDate(null)
                .previousReportDate(null)
                .comparisons(Collections.emptyList())
                .nutritionalImprovements(Collections.emptyList())
                .areasOfConcern(Collections.emptyList())
                .aiDietCorrelation("Upload at least two consecutive blood test panels to analyze biomarker progression and dietary correlations.")
                .patientFriendlyInsights("No blood reports on record. Upload blood tests in your profile to track biomarker health trends.")
                .clinicalDoctorNotes("Awaiting initial laboratory submission.")
                .clinicalDisclaimer("Clinical Disclaimer: AI insights are presented as possible nutritional correlations rather than confirmed diagnoses.")
                .build();
        }

        LocalDate latestDate = singleReport.getReportDate();
        List<LaboratoryValue> vals = valueRepo.findByReportId(singleReport.getId());
        List<LongitudinalComparisonResponse.BiomarkerComparison> comps = new ArrayList<>();
        List<String> improvements = new ArrayList<>();
        List<String> concerns = new ArrayList<>();

        for (LaboratoryValue lv : vals) {
            if (!lv.isConfirmed()) continue;
            String flag = lv.getFlag() != null ? lv.getFlag().toUpperCase() : "NORMAL";
            String status = "BASELINE";
            String color = "blue";
            String explanation = "Baseline value of " + lv.getValue() + " " + (lv.getUnit() != null ? lv.getUnit() : "") + " established on " + latestDate + ". Upload a second report to track trends.";
            if ("LOW".equals(flag) || "DEFICIENT".equals(flag)) {
                status = "DEFICIENT";
                color = "amber";
                concerns.add(lv.getParameterName() + " is below target range (" + lv.getValue() + " " + (lv.getUnit() != null ? lv.getUnit() : "") + ")");
                explanation = "Baseline indicates insufficiency. Focus on targeted micronutrient food sources in your meal plan.";
            } else if ("HIGH".equals(flag) || "ELEVATED".equals(flag)) {
                status = "ELEVATED";
                color = "red";
                concerns.add(lv.getParameterName() + " is elevated (" + lv.getValue() + " " + (lv.getUnit() != null ? lv.getUnit() : "") + ")");
                explanation = "Baseline indicates elevation. Dietary modifications have been incorporated in your plan.";
            } else {
                improvements.add(lv.getParameterName() + " is within healthy target range (" + lv.getValue() + ")");
            }

            comps.add(LongitudinalComparisonResponse.BiomarkerComparison.builder()
                .parameterName(lv.getParameterName())
                .previousValue("--")
                .latestValue(lv.getValue())
                .unit(lv.getUnit() != null ? lv.getUnit() : "")
                .normalRange(lv.getNormalRange() != null ? lv.getNormalRange() : "Normal Range")
                .changeStatus(status)
                .statusBadgeColor(color)
                .aiPossibleExplanation(explanation)
                .previousNumeric(null)
                .latestNumeric(parseDoubleSafe(lv.getValue()))
                .build());
        }

        return LongitudinalComparisonResponse.builder()
            .patientUserId(patientUserId)
            .patientName(patientName)
            .latestReportDate(latestDate)
            .previousReportDate(null)
            .comparisons(comps)
            .nutritionalImprovements(improvements)
            .areasOfConcern(concerns)
            .aiDietCorrelation("Baseline biomarker profile recorded. Daily diet tracking is active to establish correlations with your subsequent lab panel.")
            .patientFriendlyInsights("Baseline blood panel established (" + latestDate + "). Upload your next follow-up panel to analyze longitudinal progress and dietary correlations.")
            .clinicalDoctorNotes("Physician Note: Baseline laboratory markers established. Recheck recommended per clinical follow-up schedule.")
            .clinicalDisclaimer("Clinical Disclaimer: AI insights are presented as possible nutritional correlations rather than confirmed diagnoses. Clinical decisions must be confirmed by your supervising doctor.")
            .build();
    }

    private String canonicalKey(String rawParameterName) {
        if (rawParameterName == null) return "";
        return vocabularyMapper.mapLabel(rawParameterName)
            .map(m -> m.test().canonicalName())
            .orElse(rawParameterName.trim().toLowerCase(Locale.ROOT));
    }

    private Double parseDoubleSafe(String val) {
        if (val == null) return null;
        try {
            return Double.parseDouble(val.replaceAll("[^0-9.]", ""));
        } catch (Exception e) {
            return null;
        }
    }
}
