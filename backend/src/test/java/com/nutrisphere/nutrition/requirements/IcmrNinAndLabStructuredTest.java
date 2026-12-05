package com.nutrisphere.nutrition.requirements;

import com.nutrisphere.common.enums.ActivityLevel;
import com.nutrisphere.common.enums.Gender;
import com.nutrisphere.medical.laboratory.LaboratoryValue;
import com.nutrisphere.medical.laboratory.StructuredLabAnalyzer;
import com.nutrisphere.medical.laboratory.dto.LabFindingDto;
import com.nutrisphere.nutrition.requirements.dto.NutrientDetailDto;
import com.nutrisphere.nutrition.requirements.dto.RequirementCalculationRequest;
import com.nutrisphere.nutrition.requirements.dto.RequirementResponse;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class IcmrNinAndLabStructuredTest {

    @Test
    void lookup_ReturnsAgeSexAndLifeStageRowsWithMicros() {
        IcmrNinReferenceService refService = new IcmrNinReferenceService();
        assertEquals("ICMR-NIN-2020-v1.0", refService.getVersion());

        var adultMale = refService.lookup(30, Gender.MALE, "ADULT");
        assertEquals("ADULT_MALE", adultMale.getRowId());
        assertEquals(1000.0, adultMale.getCalciumMg());
        assertEquals(150.0, adultMale.getIodineMcg());
        assertEquals(40.0, adultMale.getSeleniumMcg());
        assertEquals(1.7, adultMale.getCopperMg());
        assertEquals(17.0, adultMale.getZincMg());
        assertEquals(440.0, adultMale.getMagnesiumMg());

        var pregnant = refService.lookup(27, Gender.FEMALE, "PREGNANCY");
        assertEquals("PREGNANT_FEMALE", pregnant.getRowId());
        assertEquals(570.0, pregnant.getVitaminB9Mcg());
        assertEquals(220.0, pregnant.getIodineMcg());

        var elderly = refService.lookup(68, Gender.FEMALE, null);
        assertEquals("ELDERLY_FEMALE", elderly.getRowId());
        assertEquals(1200.0, elderly.getCalciumMg());
    }

    @Test
    void calculator_UsesVersionedDatasetAndMarksUncomputableActualsAsInsufficientData() {
        RequirementCalculator calc = new RequirementCalculator(new IcmrNinReferenceService());
        RequirementCalculationRequest req = RequirementCalculationRequest.builder()
            .gender(Gender.FEMALE)
            .ageYears(29)
            .heightCm(162.0)
            .weightKg(58.0)
            .activityLevel(ActivityLevel.MODERATELY_ACTIVE)
            .lifeStage("LACTATION_0_6M")
            .goal("MAINTENANCE")
            .build();

        RequirementResponse resp = calc.calculate(req);
        assertEquals("ICMR-NIN-2020-v1.0", resp.getReferenceVersion());
        assertEquals("LACTATING_0_6M_FEMALE", resp.getReferenceRowId());
        assertEquals(1200.0, resp.getCalcium());
        assertEquals(280.0, resp.getIodine());
        assertEquals(50.0, resp.getSelenium());
        assertEquals(2.2, resp.getCopper());

        assertNotNull(resp.getNutrientBreakdown());
        assertTrue(resp.getNutrientBreakdown().size() >= 34);
        NutrientDetailDto iodine = resp.getNutrientBreakdown().stream()
            .filter(n -> "iodine".equals(n.getKey()))
            .findFirst()
            .orElseThrow();
        assertNull(iodine.getEstimatedActual());
        assertEquals("INSUFFICIENT_DATA", iodine.getStatus());
        assertNotNull(iodine.getWhyItMatters());
        assertNotNull(iodine.getFoodSources());
    }

    @Test
    void structuredLabAnalyzer_DetectsDeficienciesAndSkipsUnconfirmedValues() {
        StructuredLabAnalyzer analyzer = new StructuredLabAnalyzer();
        LaboratoryValue lowVitD = LaboratoryValue.builder()
            .parameterName("Vitamin D3 (25-OH)")
            .value("14.5")
            .unit("ng/mL")
            .normalRange("30.0 - 100.0")
            .confirmed(true)
            .build();
        LaboratoryValue highHba1c = LaboratoryValue.builder()
            .parameterName("HbA1c")
            .value("7.2")
            .unit("%")
            .normalRange("< 5.7")
            .confirmed(true)
            .build();
        LaboratoryValue unconfirmedFake = LaboratoryValue.builder()
            .parameterName("Vitamin B12")
            .value("90")
            .unit("pg/mL")
            .confirmed(false)
            .build();

        List<LabFindingDto> findings = analyzer.analyzeValues(List.of(lowVitD, highHba1c, unconfirmedFake), Gender.FEMALE);
        assertEquals(2, findings.size());
        assertEquals("DEFICIENCY", findings.get(0).getSeverity());
        assertEquals("HIGH", findings.get(1).getSeverity());
        assertTrue(findings.get(0).getAffectedNutrients().contains("Vitamin D"));
        assertTrue(findings.get(1).getAffectedNutrients().contains("Carbohydrates"));
    }
}
