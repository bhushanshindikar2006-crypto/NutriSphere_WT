package com.nutrisphere.medical.laboratory.extraction;

import com.nutrisphere.medical.laboratory.dto.ExtractedLabValueDto;
import com.nutrisphere.medical.laboratory.dto.LabExtractionPreviewResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Slf4j
public class LabReportParserService {

    private static final Pattern HEADER_NOISE = Pattern.compile(
        "^(patient|name|age|sex|gender|date|collected|reported|sample|id|mrn|ref\\.?\\s*by|doctor|physician|"
        + "hospital|clinic|laboratory|lab\\s+report|test\\s+name|parameter|investigation|result|units?|"
        + "reference|biological|normal\\s+range|page\\s+\\d|end\\s+of\\s+report|phone|email|address).*$",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern RANGE_PATTERN = Pattern.compile(
        "(\\d+(?:\\.\\d+)?\\s*[-–to]+\\s*\\d+(?:\\.\\d+)?|(?:<=|<|>=|>)\\s*\\d+(?:\\.\\d+)?)"
    );

    private static final Pattern UNIT_PATTERN = Pattern.compile(
        "(mL/min/1\\.73m2|mg/dL|g/dL|gm/dL|gms/dL|ug/dL|mcg/dL|ng/mL|pg/mL|mEq/L|mmol/L|umol/L|µmol/L|"
        + "nmol/L|pmol/L|uIU/mL|mIU/L|IU/L|U/L|cells/uL|K/uL|M/uL|fL|g/L|%)",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern NUMERIC_TOKEN = Pattern.compile("(?<![\\w.-])([<>]?\\s*\\d+(?:,\\d{3})*(?:\\.\\d+)?)(?![\\w-])");
    private static final Pattern UNPARSEABLE_MARKER = Pattern.compile("\\b(nd|n/d|pending|illegible|\\*\\*+|---|na|n/a|qns|hemolyzed)\\b", Pattern.CASE_INSENSITIVE);

    private final LabVocabularyMapper vocabularyMapper;
    private final LabUnitNormalizer unitNormalizer;
    private final OcrTextExtractor ocrTextExtractor;

    public LabExtractionPreviewResponse extractAndParse(MultipartFile file, Long reportId) throws IOException {
        return extractAndParse(
            file.getBytes(),
            file.getOriginalFilename(),
            file.getContentType(),
            reportId
        );
    }

    public LabExtractionPreviewResponse extractAndParse(byte[] bytes, String filename, String contentType, Long reportId) {
        List<String> warnings = new ArrayList<>();
        String extractedText = "";
        String extractionMethod = "UNSUPPORTED";
        boolean ocrAvailable = ocrTextExtractor.isAvailable();

        String lowerType = contentType != null ? contentType.toLowerCase(Locale.ROOT) : "";
        String lowerName = filename != null ? filename.toLowerCase(Locale.ROOT) : "";

        if (lowerType.contains("pdf") || lowerName.endsWith(".pdf")) {
            try (PDDocument document = PDDocument.load(bytes)) {
                PDFTextStripper stripper = new PDFTextStripper();
                stripper.setSortByPosition(true);
                String stripped = stripper.getText(document);
                if (stripped != null && stripped.replaceAll("\\s+", "").length() >= 20) {
                    extractedText = stripped;
                    extractionMethod = "PDFBOX_TEXT";
                } else {
                    extractionMethod = "PDFBOX_RENDER_OCR";
                    if (!ocrAvailable) {
                        warnings.add("Scanned PDF detected, but Tesseract OCR traineddata/binary is not available in this runtime environment. Enter lab values manually.");
                    } else {
                        StringBuilder ocrBuf = new StringBuilder();
                        PDFRenderer renderer = new PDFRenderer(document);
                        int pages = Math.min(document.getNumberOfPages(), 8);
                        for (int i = 0; i < pages; i++) {
                            BufferedImage img = renderer.renderImageWithDPI(i, 200);
                            ByteArrayOutputStream baos = new ByteArrayOutputStream();
                            ImageIO.write(img, "png", baos);
                            String pageText = ocrTextExtractor.extractText(baos.toByteArray(), filename + "_page_" + (i + 1));
                            if (pageText != null) ocrBuf.append(pageText).append("\n");
                        }
                        extractedText = ocrBuf.toString();
                    }
                }
            } catch (Exception | LinkageError e) {
                log.warn("PDF extraction/OCR error for {}: {}", filename, e.getMessage());
                warnings.add("PDF parsing/OCR encountered an error: " + e.getMessage());
                if ("PDFBOX_RENDER_OCR".equals(extractionMethod)) {
                    ocrAvailable = false;
                }
            }
        } else if (lowerType.startsWith("image/") || lowerName.matches(".*\\.(png|jpg|jpeg|webp|gif|tif|tiff)$")) {
            extractionMethod = "TESS4J_OCR";
            if (!ocrAvailable) {
                warnings.add("Tesseract OCR binary or traineddata is not available in this runtime environment. Enter lab values manually.");
            } else {
                try {
                    extractedText = ocrTextExtractor.extractText(bytes, filename);
                } catch (Exception | LinkageError e) {
                    log.warn("OCR extraction failed for {}: {}", filename, e.getMessage());
                    warnings.add("Image OCR could not extract text (" + e.getMessage() + "). Enter values manually for this report.");
                    ocrAvailable = false;
                }
            }
        } else {
            warnings.add("Unsupported file format for automated extraction: " + contentType);
        }

        List<ExtractedLabValueDto> parsed = parseRawText(extractedText, extractionMethod);
        String status;
        if (!ocrAvailable && ("TESS4J_OCR".equals(extractionMethod) || "PDFBOX_RENDER_OCR".equals(extractionMethod)) && parsed.isEmpty()) {
            status = "PARTIAL_OCR_UNAVAILABLE";
        } else if (parsed.isEmpty()) {
            status = "NO_VALUES_FOUND";
            if (warnings.isEmpty()) {
                warnings.add("No structured laboratory parameters could be reliably identified. Add or confirm values manually.");
            }
        } else {
            status = "EXTRACTED";
        }

        String preview = extractedText != null && extractedText.length() > 2000
            ? extractedText.substring(0, 2000) + "..."
            : (extractedText != null ? extractedText : "");

        return LabExtractionPreviewResponse.builder()
            .reportId(reportId)
            .fileName(filename)
            .extractionMethod(extractionMethod)
            .ocrAvailable(ocrAvailable)
            .status(status)
            .rawTextPreview(preview)
            .warnings(warnings)
            .extractedValues(parsed)
            .build();
    }

    public List<ExtractedLabValueDto> parseRawText(String rawText, String extractionMethod) {
        if (rawText == null || rawText.isBlank()) {
            return Collections.emptyList();
        }

        List<ExtractedLabValueDto> rows = new ArrayList<>();
        List<String> unknownLabels = new ArrayList<>();
        String[] lines = rawText.split("\\r?\\n");

        for (String rawLine : lines) {
            String line = rawLine.replace("|", "   ").replace("\t", "   ").trim();
            if (line.length() < 4 || HEADER_NOISE.matcher(line).matches()) {
                continue;
            }

            Optional<ExtractedLabValueDto> parsed = parseSingleLine(line, extractionMethod);
            if (parsed.isPresent()) {
                ExtractedLabValueDto dto = parsed.get();
                if ("UNMAPPED".equals(dto.getNotes()) && dto.getRawLabel() != null) {
                    unknownLabels.add(dto.getRawLabel());
                }
                rows.add(dto);
            }
        }

        // Optional AI label-only normalization pass for unknown labels (strictly never supplies numbers)
        if (!unknownLabels.isEmpty()) {
            Map<String, LabVocabularyMapper.CanonicalLabTest> aiMapped = vocabularyMapper.mapUnknownLabelsWithAiIfEnabled(unknownLabels);
            for (ExtractedLabValueDto row : rows) {
                if ("UNMAPPED".equals(row.getNotes()) && aiMapped.containsKey(row.getRawLabel())) {
                    LabVocabularyMapper.CanonicalLabTest canon = aiMapped.get(row.getRawLabel());
                    row.setCanonicalName(canon.canonicalName());
                    row.setExtractionSource("AI_VOCAB_MAPPED");
                    row.setNotes("Test label normalized from fixed vocabulary");
                    if (row.getNormalRange() == null || row.getNormalRange().isBlank()) {
                        row.setNormalRange(canon.defaultRange());
                    }
                    if (row.getNumericValue() != null) {
                        LabUnitNormalizer.NormalizationResult normRes = unitNormalizer.normalize(
                            canon.canonicalName(),
                            row.getNumericValue(),
                            row.getRawUnit() != null && !row.getRawUnit().isBlank() ? row.getRawUnit() : canon.defaultUnit()
                        );
                        row.setNormalizedValue(normRes.value());
                        row.setNormalizedUnit(normRes.unit());
                        row.setUnitConverted(normRes.converted());
                        row.setConfidence(Math.min(0.85, row.getConfidence() + 0.15));
                        row.setConfidenceLevel(toLevel(row.getConfidence(), row.isNeedsManualEntry()));
                    }
                } else if ("UNMAPPED".equals(row.getNotes())) {
                    row.setNotes(null);
                }
            }
        }

        return rows;
    }

    private Optional<ExtractedLabValueDto> parseSingleLine(String line, String extractionMethod) {
        String sourceTag = "PDFBOX_TEXT".equals(extractionMethod) ? "PDF_TEXT"
            : ("PDFBOX_RENDER_OCR".equals(extractionMethod) ? "OCR_PDF_RENDER" : "OCR_IMAGE");

        // Extract trailing reference range first so its digits don't confuse measured value
        String working = line;
        String range = null;
        Matcher rangeMatcher = RANGE_PATTERN.matcher(working);
        String lastRange = null;
        int lastRangeStart = -1;
        while (rangeMatcher.find()) {
            lastRange = rangeMatcher.group(1).trim();
            lastRangeStart = rangeMatcher.start();
        }
        // Only treat the last range-like expression as ref range if preceded by whitespace/paren/delimiter and another token before it
        if (lastRange != null && lastRangeStart > 4) {
            range = lastRange.replace("–", "-").replaceAll("\\s+", " ").trim();
            working = working.substring(0, lastRangeStart).replaceAll("[(\\[\\s]+$", "").trim();
        }

        // Check unit
        String unit = null;
        Matcher unitMatcher = UNIT_PATTERN.matcher(working);
        if (unitMatcher.find()) {
            unit = unitMatcher.group(1).trim();
            working = (working.substring(0, unitMatcher.start()) + " " + working.substring(unitMatcher.end())).trim();
        }

        // Check numeric value or unparseable marker
        boolean unparseableMarker = UNPARSEABLE_MARKER.matcher(working).find();
        Double measuredNum = null;
        String labelCandidate = working;

        Matcher numMatcher = NUMERIC_TOKEN.matcher(working);
        int matchIdx = -1;
        while (numMatcher.find()) {
            // Pick the value token that appears after label words (not prefix like 25 in "25(OH)")
            int idx = numMatcher.start();
            String before = working.substring(0, idx).trim();
            if (!before.isEmpty() && before.matches(".*[A-Za-z].*")) {
                // Skip biochemical prefixes like "25(OH)" or "B12"
                String afterNum = working.substring(numMatcher.end()).trim().toLowerCase(Locale.ROOT);
                String prefixTail = idx > 0 ? working.substring(Math.max(0, idx - 2), idx).toLowerCase(Locale.ROOT) : "";
                if (afterNum.startsWith("(oh)") || prefixTail.endsWith("b")) {
                    continue;
                }
                String cleanedNum = numMatcher.group(1).replaceAll("[<>\\s,]", "");
                try {
                    measuredNum = Double.parseDouble(cleanedNum);
                    matchIdx = idx;
                } catch (NumberFormatException ignored) {
                    measuredNum = null;
                }
            } else if (before.isEmpty()) {
                // Prefix number at very start of line such as "25(OH) Vit D..." - check if followed by (OH)
                String afterNum = working.substring(numMatcher.end()).trim().toLowerCase(Locale.ROOT);
                if (afterNum.startsWith("(oh)")) {
                    continue;
                }
            }
        }

        if (matchIdx > 0) {
            labelCandidate = working.substring(0, matchIdx).replaceAll("[:\\-\\s]+$", "").trim();
        } else {
            labelCandidate = working.replaceAll("[:\\-\\s]+$", "").trim();
        }

        if (labelCandidate.length() < 2 || !labelCandidate.matches(".*[A-Za-z].*")) {
            return Optional.empty();
        }

        Optional<LabVocabularyMapper.VocabularyMatch> vocabHit = vocabularyMapper.mapLabel(labelCandidate);

        // If neither known vocabulary match nor measured number, skip non-test prose lines
        if (vocabHit.isEmpty() && measuredNum == null) {
            return Optional.empty();
        }

        String canonicalName = vocabHit.map(v -> v.test().canonicalName()).orElse(labelCandidate);
        if ((range == null || range.isBlank()) && vocabHit.isPresent()) {
            range = vocabHit.get().test().defaultRange();
        }
        String effectiveRawUnit = unit != null ? unit : vocabHit.map(v -> v.test().defaultUnit()).orElse("");

        boolean needsManual = measuredNum == null || unparseableMarker;
        Double normalizedVal = null;
        String normalizedUnit = effectiveRawUnit;
        boolean converted = false;
        String note = vocabHit.isEmpty() ? "UNMAPPED" : null;

        if (!needsManual) {
            LabUnitNormalizer.NormalizationResult norm = unitNormalizer.normalize(canonicalName, measuredNum, effectiveRawUnit);
            normalizedVal = norm.value();
            normalizedUnit = norm.unit();
            converted = norm.converted();
            if (norm.note() != null) {
                note = norm.note();
            }
        } else {
            // Never supply or fabricate a number when missing or unparseable
            measuredNum = null;
            note = "Value unreadable or pending in source document — enter manually";
        }

        double conf;
        if (needsManual) {
            conf = 0.0;
        } else {
            conf = vocabHit.map(LabVocabularyMapper.VocabularyMatch::labelConfidence).orElse(0.50);
            if (unit != null) conf += 0.04;
            if (lastRange != null) conf += 0.03;
            if ("OCR_IMAGE".equals(sourceTag) || "OCR_PDF_RENDER".equals(sourceTag)) {
                conf -= 0.12;
            }
            conf = Math.max(0.1, Math.min(0.99, Math.round(conf * 100.0) / 100.0));
        }

        return Optional.of(ExtractedLabValueDto.builder()
            .rawLabel(labelCandidate)
            .canonicalName(canonicalName)
            .numericValue(measuredNum)
            .measuredValueText(needsManual ? "" : formatNumber(normalizedVal))
            .rawUnit(unit != null ? unit : "")
            .normalizedValue(normalizedVal)
            .normalizedUnit(normalizedUnit)
            .normalRange(range != null ? range : "")
            .unitConverted(converted)
            .confidence(conf)
            .confidenceLevel(toLevel(conf, needsManual))
            .needsManualEntry(needsManual)
            .extractionSource(sourceTag)
            .notes(note)
            .build());
    }

    private String toLevel(double conf, boolean needsManual) {
        if (needsManual || conf <= 0.0) return "UNPARSEABLE";
        if (conf >= 0.80) return "HIGH";
        if (conf >= 0.55) return "MEDIUM";
        return "LOW";
    }

    private String formatNumber(Double d) {
        if (d == null) return "";
        if (Math.abs(d - Math.rint(d)) < 0.001) {
            return String.valueOf(Math.round(d));
        }
        return String.valueOf(d);
    }
}
