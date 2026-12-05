package com.nutrisphere.nutrition.dietplan;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConfigurationProperties(prefix = "nutrisphere.plan-validation")
@Data
public class PlanValidationProperties {
    private double calorieTolerancePct = 0.15;
    private double proteinTolerancePct = 0.25;
    private double carbsTolerancePct = 0.25;
    private double fatTolerancePct = 0.30;
    private int noRepeatWindowDays = 3;
    private int maxRegenerationAttempts = 3;
    private double ckdMaxSodiumMg = 1800.0;
    private double ckdMaxProteinFactorOverTarget = 1.15;
    private double hypertensionMaxSodiumMg = 1800.0;
    private double diabetesMinFiberG = 20.0;
    private double diabetesMaxCarbFactorOverTarget = 1.15;
}
