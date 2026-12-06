package com.nutrisphere.medical.laboratory.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LabExtractionPreviewResponse {
    private Long reportId;
    private String fileName;
    private String filePath;
    private Long fileSize;
    private String extractionMethod; // PDFBOX_TEXT | TESS4J_OCR | PDFBOX_RENDER_OCR | UNSUPPORTED
    private boolean ocrAvailable;
    private String status; // EXTRACTED | PARTIAL_OCR_UNAVAILABLE | NO_VALUES_FOUND
    private String rawTextPreview;
    private List<String> warnings;
    private List<ExtractedLabValueDto> extractedValues;
}
