package com.nutrisphere.nutrition.requirements.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;

@Data
public class RequirementRequest {
    @NotNull(message = "patientUserId is required")
    private Long patientUserId;
    @NotNull @Positive(message = "caloriesTarget must be positive")
    private Double caloriesTarget;
    @Positive private Double proteinGTarget;
    @Positive private Double carbsGTarget;
    @Positive private Double fatGTarget;
    @Positive private Double fiberGTarget;
    @Positive private Double waterMlTarget;
    private Double bmr;
    private Double tdee;
    private String referenceVersion;
    private String referenceRowId;
    private String assumptionsJson;
    private String micronutrientsJson;
    private String calculationMethod;
    private String notes;
}
