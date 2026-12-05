package com.nutrisphere.nutrition.requirements.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NutrientDetailDto {
    private String key;
    private String name;
    private String category; // MACRO | VITAMIN | MINERAL
    private String unit;
    private Double referenceValue;
    private Double patientTarget;
    private Double estimatedActual; // null when reliably uncomputable
    private String status; // OPTIMAL | LOW | ELEVATED | DEFICIENT | INSUFFICIENT_DATA
    private String whyItMatters;
    private String foodSources;
    private boolean ceiling;
}
