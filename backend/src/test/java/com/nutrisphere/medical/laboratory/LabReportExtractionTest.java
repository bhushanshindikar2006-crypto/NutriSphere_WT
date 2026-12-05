package com.nutrisphere.medical.laboratory;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.nutrisphere.common.enums.Gender;
import com.nutrisphere.integrations.ai.AIProviderClient;
import com.nutrisphere.integrations.ai.AIProviderConfig;
import com.nutrisphere.medical.laboratory.dto.ConfirmLabValuesRequest;
import com.nutrisphere.medical.laboratory.dto.ExtractedLabValueDto;
import com.nutrisphere.medical.laboratory.dto.LabExtractionPreviewResponse;
import com.nutrisphere.medical.laboratory.extraction.LabReportParserService;
import com.nutrisphere.medical.laboratory.extraction.LabUnitNormalizer;
import com.nutrisphere.medical.laboratory.extraction.LabVocabularyMapper;
import com.nutrisphere.medical.laboratory.extraction.OcrTextExtractor;
import com.nutrisphere.user.UserRepository;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.io.ByteArrayOutputStream;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

class LabReportExtractionTest {

    private byte[] createSamplePdfBytes(List<String> lines) throws Exception {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PDPage page = new PDPage();
            doc.addPage(page);
            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                cs.beginText();
                cs.setFont(PDType1Font.HELVETICA, 11);
                cs.newLineAtOffset(40, 740);
                for (String line : lines) {
                    cs.showText(line);
                    cs.newLineAtOffset(0, -18);
                }
                cs.endText();
            }
            doc.save(baos);
            return baos.toByteArray();
        }
    }

    @Test
    void extractsPdfLabReportWithUnitConversionAndNeverInventsUnparseableNumbers() throws Exception {
        byte[] pdfBytes = createSamplePdfBytes(List.of(
            "Patient Name: Anita Sharma",
            "Investigation   Result   Units   Reference Range",
            "Hemoglobin (Hb)   10.8   g/dL   12.0 - 16.0",
            "25(OH) Vit D Serum   45   nmol/L   30 - 100",
            "Fasting Blood Glucose   6.8   mmol/L   70 - 99",
            "HbA1c   7.4   %   < 5.7",
            "Serum Ferritin   ---   ng/mL   30 - 200",
            "Vitamin B12   Pending   pg/mL   200 - 900"
        ));

        OcrTextExtractor disabledOcr = new OcrTextExtractor() {
            @Override public boolean isAvailable() { return false; }
            @Override public String extractText(byte[] bytes, String filename) { return ""; }
        };

        LabReportParserService parser = new LabReportParserService(
            new LabVocabularyMapper(),
            new LabUnitNormalizer(),
            disabledOcr
        );

        LabExtractionPreviewResponse preview = parser.extractAndParse(pdfBytes, "sample_report.pdf", "application/pdf", null);

        assertEquals("PDFBOX_TEXT", preview.getExtractionMethod());
        assertEquals("EXTRACTED", preview.getStatus());

        ExtractedLabValueDto hb = preview.getExtractedValues().stream()
            .filter(v -> "Hemoglobin".equals(v.getCanonicalName()))
            .findFirst().orElseThrow();
        assertEquals(10.8, hb.getNormalizedValue(), 0.01);
        assertEquals("g/dL", hb.getNormalizedUnit());
        assertFalse(hb.isNeedsManualEntry());
        assertEquals("HIGH", hb.getConfidenceLevel());

        ExtractedLabValueDto vitD = preview.getExtractedValues().stream()
            .filter(v -> "Vitamin D (25-OH)".equals(v.getCanonicalName()))
            .findFirst().orElseThrow();
        assertTrue(vitD.isUnitConverted());
        assertEquals("ng/mL", vitD.getNormalizedUnit());
        assertEquals(18.03, vitD.getNormalizedValue(), 0.1);

        ExtractedLabValueDto fbg = preview.getExtractedValues().stream()
            .filter(v -> "Fasting Blood Glucose".equals(v.getCanonicalName()))
            .findFirst().orElseThrow();
        assertTrue(fbg.isUnitConverted());
        assertEquals("mg/dL", fbg.getNormalizedUnit());
        assertEquals(122.51, fbg.getNormalizedValue(), 0.1);

        ExtractedLabValueDto ferritin = preview.getExtractedValues().stream()
            .filter(v -> "Serum Ferritin".equals(v.getCanonicalName()))
            .findFirst().orElseThrow();
        assertNull(ferritin.getNumericValue(), "Unparseable '---' must remain null");
        assertEquals("", ferritin.getMeasuredValueText());
        assertTrue(ferritin.isNeedsManualEntry());
        assertEquals("UNPARSEABLE", ferritin.getConfidenceLevel());
        assertEquals(0.0, ferritin.getConfidence());

        ExtractedLabValueDto b12 = preview.getExtractedValues().stream()
            .filter(v -> "Vitamin B12".equals(v.getCanonicalName()))
            .findFirst().orElseThrow();
        assertNull(b12.getNumericValue(), "Pending value must never be fabricated");
        assertTrue(b12.isNeedsManualEntry());
    }

    @Test
    void extractsImageViaOcrAndUsesAiOnlyForFixedVocabularyMappingNeverForNumbers() throws Exception {
        AIProviderConfig aiConfig = new AIProviderConfig();
        aiConfig.setEnabled(true);
        aiConfig.setProvider("openai");
        aiConfig.setApiKey("test-key");

        AIProviderClient aiClient = Mockito.mock(AIProviderClient.class);
        // Simulate AI attempting a valid canonical mapping alongside an out-of-vocabulary bogus key
        when(aiClient.generateStructuredJson(anyString(), anyString(), any()))
            .thenReturn("{\"Average Glucose Glycation Metric\": \"HbA1c\", \"MadeUp Test\": \"NotInVocabulary\"}");

        LabVocabularyMapper vocabMapper = new LabVocabularyMapper(aiConfig, aiClient, new ObjectMapper());

        OcrTextExtractor mockOcr = new OcrTextExtractor() {
            @Override public boolean isAvailable() { return true; }
            @Override public String extractText(byte[] bytes, String filename) {
                return """
                    Average Glucose Glycation Metric   8.1   %   < 5.7
                    MadeUp Test   42   U/L   10 - 50
                    S. Creatinine   1.4   mg/dL   0.6 - 1.3
                    """;
            }
        };

        LabReportParserService parser = new LabReportParserService(vocabMapper, new LabUnitNormalizer(), mockOcr);
        LabExtractionPreviewResponse preview = parser.extractAndParse(new byte[]{1, 2, 3, 4}, "scan.png", "image/png", 10L);

        assertEquals("TESS4J_OCR", preview.getExtractionMethod());
        ExtractedLabValueDto a1c = preview.getExtractedValues().stream()
            .filter(v -> "HbA1c".equals(v.getCanonicalName()))
            .findFirst().orElseThrow();
        assertEquals(8.1, a1c.getNormalizedValue(), 0.01);
        assertEquals("AI_VOCAB_MAPPED", a1c.getExtractionSource());

        ExtractedLabValueDto madeUp = preview.getExtractedValues().stream()
            .filter(v -> "MadeUp Test".equals(v.getRawLabel()))
            .findFirst().orElseThrow();
        assertEquals("MadeUp Test", madeUp.getCanonicalName(), "Bogus AI mapping outside fixed vocabulary must be ignored");
    }

    @Test
    void unconfirmedValuesAreExcludedUntilConfirmedByPatientOrDoctor() {
        LaboratoryReportRepository reportRepo = Mockito.mock(LaboratoryReportRepository.class);
        LaboratoryValueRepository valueRepo = Mockito.mock(LaboratoryValueRepository.class);
        UserRepository userRepo = Mockito.mock(UserRepository.class);

        LaboratoryReport report = LaboratoryReport.builder().patientUserId(5L).title("Panel").reportDate(LocalDate.now()).build();
        report.setId(99L);
        when(reportRepo.findById(99L)).thenReturn(Optional.of(report));
        when(reportRepo.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(valueRepo.save(any())).thenAnswer(inv -> inv.getArgument(0));

        LaboratoryValue unconfirmed = LaboratoryValue.builder()
            .reportId(99L).parameterName("Hemoglobin").value("8.5").unit("g/dL").confirmed(false).build();
        when(valueRepo.findByReportId(99L)).thenReturn(List.of(unconfirmed));

        StructuredLabAnalyzer analyzer = new StructuredLabAnalyzer();
        assertTrue(analyzer.analyzeValues(List.of(unconfirmed), Gender.FEMALE).isEmpty());

        LaboratoryService service = new LaboratoryService(reportRepo, valueRepo, userRepo, analyzer);
        ConfirmLabValuesRequest confirmReq = ConfirmLabValuesRequest.builder()
            .extractionMethod("PDFBOX_TEXT")
            .values(List.of(
                ConfirmLabValuesRequest.ConfirmedValueItem.builder()
                    .parameterName("Hemoglobin").value("8.5").unit("g/dL").normalRange("12.0 - 16.0").confidenceScore(0.95).build(),
                ConfirmLabValuesRequest.ConfirmedValueItem.builder()
                    .parameterName("Serum Ferritin").value("").unit("ng/mL").build() // blank skipped!
            ))
            .build();

        List<LaboratoryValue> saved = service.confirmExtractedValues(99L, confirmReq);
        assertEquals(1, saved.size(), "Empty unconfirmed rows must not be stored");
        assertTrue(saved.get(0).isConfirmed());
        assertEquals("DEFICIENCY", saved.get(0).getAbnormalityStatus());
        assertEquals(8.5, saved.get(0).getNumericValue(), 0.01);
        assertEquals("CONFIRMED", report.getExtractionStatus());
    }
}
