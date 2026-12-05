package com.nutrisphere.medical.laboratory.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LabFindingDto {
    private Long valueId;
    private String parameterName;
    private Double measuredValue;
    private String rawValue;
    private String unit;
    private String referenceRange;
    private Double refLow;
    private Double refHigh;
    private String severity; // NORMAL | DEFICIENCY | LOW | ELEVATED | HIGH | CRITICAL
    private String summary;
    private List<String> affectedNutrients;
}
