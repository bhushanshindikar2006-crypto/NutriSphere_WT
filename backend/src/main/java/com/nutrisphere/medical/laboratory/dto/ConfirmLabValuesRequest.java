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
public class ConfirmLabValuesRequest {
    private String extractionMethod;
    private List<ConfirmedValueItem> values;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ConfirmedValueItem {
        private Long valueId;
        private String rawLabel;
        private String originalExtractedValue;
        private String parameterName;
        private String value;
        private String unit;
        private String normalRange;
        private String flag;
        private Double confidenceScore;
    }
}
