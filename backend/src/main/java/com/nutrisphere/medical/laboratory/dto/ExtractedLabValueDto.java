package com.nutrisphere.medical.laboratory.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ExtractedLabValueDto {
    private String rawLabel;
    private String canonicalName;
    private Double numericValue;
    private String measuredValueText;
    private String rawUnit;
    private Double normalizedValue;
    private String normalizedUnit;
    private String normalRange;
    private boolean unitConverted;
    private double confidence;
    private String confidenceLevel; // HIGH | MEDIUM | LOW | UNPARSEABLE
    private boolean needsManualEntry;
    private String extractionSource; // PDF_TEXT | OCR_IMAGE | OCR_PDF_RENDER | DETERMINISTIC_VOCAB | AI_VOCAB_MAPPED
    private String notes;
}
