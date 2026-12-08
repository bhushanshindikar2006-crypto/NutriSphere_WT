package com.nutrisphere.nutrition.requirements;

import com.nutrisphere.common.enums.*;
import com.nutrisphere.nutrition.requirements.IcmrNinReferenceService.ReferenceRow;
import com.nutrisphere.nutrition.requirements.dto.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

/**
 * Transparent, validated clinical nutrition requirement calculation.
 * Combines Mifflin-St Jeor / Harris-Benedict BMR models with versioned
 * ICMR-NIN 2020 Reference Rows (icmr_nin_2020_rda.json), dynamically adjusted
 * for clinical conditions and structured laboratory findings.
 */
@Component
public class RequirementCalculator {

    private final IcmrNinReferenceService icmrReferenceService;

    public RequirementCalculator() {
        this(new IcmrNinReferenceService());
    }

    @Autowired
    public RequirementCalculator(IcmrNinReferenceService icmrReferenceService) {
        this.icmrReferenceService = icmrReferenceService;
    }

    public RequirementResponse calculate(RequirementCalculationRequest req) {
        boolean isMale = req.getGender() == Gender.MALE;
        double weight = req.getWeightKg();
        double height = req.getHeightCm();
        int age = req.getAgeYears();

        ReferenceRow refRow = icmrReferenceService.lookup(age, req.getGender(), req.getLifeStage());

        // 1. Basal Metabolic Rate (BMR) Calculation
        double bmr;
        boolean useHarrisBenedict = "HARRIS_BENEDICT".equalsIgnoreCase(req.getFormula());
        if (useHarrisBenedict) {
            bmr = isMale
                ? 88.362 + (13.397 * weight) + (4.799 * height) - (5.677 * age)
                : 447.593 + (9.247 * weight) + (3.098 * height) - (4.330 * age);
        } else {
            bmr = isMale
                ? (10.0 * weight) + (6.25 * height) - (5.0 * age) + 5.0
                : (10.0 * weight) + (6.25 * height) - (5.0 * age) - 161.0;
        }

        // 2. Physical Activity Multiplier -> TDEE
        double actMult = switch (req.getActivityLevel()) {
            case SEDENTARY -> 1.2;
            case LIGHTLY_ACTIVE -> 1.375;
            case MODERATELY_ACTIVE -> 1.55;
            case VERY_ACTIVE -> 1.725;
            case EXTRA_ACTIVE -> 1.9;
        };
        double tdee = bmr * actMult;

        // 3. Goal Adjustment
        String goal = req.getGoal() != null ? req.getGoal().toUpperCase() : "MAINTENANCE";
        double targetCal = switch (goal) {
            case "FAT_LOSS", "WEIGHT_LOSS" -> tdee - 500.0;
            case "MILD_LOSS" -> tdee - 250.0;
            case "MUSCLE_GAIN", "MUSCLE_BUILD" -> tdee + 300.0;
            case "WEIGHT_GAIN" -> tdee + 500.0;
            default -> tdee;
        };
        if ("PREGNANCY".equalsIgnoreCase(refRow.getLifeStage())) {
            targetCal += 350.0;
        } else if (refRow.getLifeStage() != null && refRow.getLifeStage().startsWith("LACTATION")) {
            targetCal += 520.0;
        }
        targetCal = Math.max(1200.0, Math.min(4200.0, targetCal));

        // 4. Clinical Context Flags (from both diagnosed condition list AND confirmed lab abnormalities)
        List<String> conditions = req.getConditions() != null ? req.getConditions() : new ArrayList<>();
        List<String> deficiencies = req.getDeficiencies() != null ? req.getDeficiencies() : new ArrayList<>();

        boolean hasDiabetes = conditions.stream().anyMatch(c -> c.toLowerCase().contains("diabetes") || c.toLowerCase().contains("glucose") || c.toLowerCase().contains("hba1c"))
            || deficiencies.stream().anyMatch(d -> d.toLowerCase().contains("glucose") || d.toLowerCase().contains("hba1c"));
        boolean hasPcos = conditions.stream().anyMatch(c -> c.toLowerCase().contains("pcos") || c.toLowerCase().contains("pcod"));
        boolean hasHypertension = conditions.stream().anyMatch(c -> c.toLowerCase().contains("hypertension") || c.toLowerCase().contains("blood pressure"));
        boolean hasCkd = conditions.stream().anyMatch(c -> c.toLowerCase().contains("ckd") || c.toLowerCase().contains("kidney") || c.toLowerCase().contains("renal") || c.toLowerCase().contains("creatinine"))
            || deficiencies.stream().anyMatch(d -> d.toLowerCase().contains("creatinine") || d.toLowerCase().contains("egfr"));
        boolean hasHyperlipidemia = conditions.stream().anyMatch(c -> c.toLowerCase().contains("cholesterol") || c.toLowerCase().contains("lipid") || c.toLowerCase().contains("ldl"))
            || deficiencies.stream().anyMatch(d -> d.toLowerCase().contains("ldl") || d.toLowerCase().contains("cholesterol") || d.toLowerCase().contains("triglyceride"));

        boolean hasVitDDeficiency = deficiencies.stream().anyMatch(d -> d.toLowerCase().contains("vitamin d") || d.toLowerCase().contains("25-oh"));
        boolean hasB12Deficiency = deficiencies.stream().anyMatch(d -> d.toLowerCase().contains("b12") || d.toLowerCase().contains("cobalamin"));
        boolean hasIronDeficiency = deficiencies.stream().anyMatch(d -> d.toLowerCase().contains("iron") || d.toLowerCase().contains("ferritin") || d.toLowerCase().contains("anemia"));
        boolean hasCalciumDeficiency = deficiencies.stream().anyMatch(d -> d.toLowerCase().contains("calcium"));
        boolean hasZincDeficiency = deficiencies.stream().anyMatch(d -> d.toLowerCase().contains("zinc"));
        boolean hasFolateDeficiency = deficiencies.stream().anyMatch(d -> d.toLowerCase().contains("folate") || d.toLowerCase().contains("b9"));

        // 5. Macronutrient Calculation
        double proteinMultiplier = 1.2;
        if (hasCkd) {
            proteinMultiplier = 0.8;
        } else if (goal.contains("MUSCLE") || req.getActivityLevel() == ActivityLevel.VERY_ACTIVE || req.getActivityLevel() == ActivityLevel.EXTRA_ACTIVE) {
            proteinMultiplier = 1.8;
        } else if (hasPcos || goal.contains("LOSS")) {
            proteinMultiplier = 1.5;
        }
        double proteinG = Math.round(weight * proteinMultiplier * 10.0) / 10.0;
        double proteinCalories = proteinG * 4.0;

        double fatPercent = 0.26;
        if (hasHyperlipidemia) fatPercent = 0.22;
        else if (hasPcos) fatPercent = 0.29;
        double fatG = Math.round(((targetCal * fatPercent) / 9.0) * 10.0) / 10.0;
        double fatCalories = fatG * 9.0;

        double satFatMax = Math.round(((targetCal * (hasHyperlipidemia ? 0.06 : 0.08)) / 9.0) * 10.0) / 10.0;
        double mufaG = Math.round((fatG * 0.50) * 10.0) / 10.0;
        double pufaG = Math.round((fatG * 0.28) * 10.0) / 10.0;

        double remainingCalories = targetCal - proteinCalories - fatCalories;
        List<String> clinicalAssumptions = new ArrayList<>();
        clinicalAssumptions.add("Energy model: " + (useHarrisBenedict ? "Harris-Benedict" : "Mifflin-St Jeor") + " (BMR * activity factor " + actMult + ").");
        clinicalAssumptions.add("Micronutrient baseline row: " + icmrReferenceService.getVersion() + " [" + refRow.getRowId() + ", " + refRow.getLifeStage() + "].");
        if (req.getGender() == Gender.OTHER) {
            clinicalAssumptions.add("Sex recorded as OTHER: adult female BMR equation (-161) and ICMR reference row applied; clinician confirmation recommended.");
        }
        if (("PREGNANCY".equalsIgnoreCase(refRow.getLifeStage()) || (refRow.getLifeStage() != null && refRow.getLifeStage().startsWith("LACTATION")))
                && goal.contains("LOSS")) {
            clinicalAssumptions.add("WARNING: Weight-loss deficit requested alongside pregnancy/lactation; verify caloric adequacy clinically.");
        }
        if (hasCkd) {
            clinicalAssumptions.add("CKD renal protocol: protein capped at 0.8 g/kg; potassium <= 2200 mg, phosphorus <= 700 mg. Individualize fluid target by urine output/eGFR.");
        }
        if (remainingCalories < 400.0) {
            // Rebalance fat down toward minimum 15% kcal so macro calories still respect targetCal cleanly
            double maxFatCal = Math.max(targetCal * 0.15, targetCal - proteinCalories - 400.0);
            fatCalories = Math.max(0.0, Math.min(fatCalories, maxFatCal));
            fatG = Math.round((fatCalories / 9.0) * 10.0) / 10.0;
            satFatMax = Math.round(((targetCal * (hasHyperlipidemia ? 0.06 : 0.08)) / 9.0) * 10.0) / 10.0;
            mufaG = Math.round((fatG * 0.50) * 10.0) / 10.0;
            pufaG = Math.round((fatG * 0.28) * 10.0) / 10.0;
            remainingCalories = Math.max(400.0, targetCal - proteinCalories - fatCalories);
            clinicalAssumptions.add("Minimum 100g/day carbohydrate floor retained; dietary fat scaled within 15%-26% to preserve energy ceiling.");
        }
        double carbsG = Math.round((remainingCalories / 4.0) * 10.0) / 10.0;

        double fiberG = (hasDiabetes || hasPcos || hasHyperlipidemia)
            ? Math.max(refRow.getFiberG(), 38.0)
            : refRow.getFiberG();
        double addedSugarG = (hasDiabetes || hasPcos) ? 0.0 : 18.0;

        double waterBonus = (req.getActivityLevel() == ActivityLevel.VERY_ACTIVE || req.getActivityLevel() == ActivityLevel.EXTRA_ACTIVE) ? 600.0 : 300.0;
        double waterMl = Math.round((weight * 35.0 + waterBonus) / 50.0) * 50.0;

        // 6. Micronutrient Calculation driven strictly from versioned ICMR-NIN 2020 ReferenceRow
        double vitA = refRow.getVitaminAMcg();
        double vitB1 = refRow.getVitaminB1Mg();
        double vitB2 = refRow.getVitaminB2Mg();
        double vitB3 = refRow.getVitaminB3Mg();
        double vitB5 = refRow.getVitaminB5Mg();
        double vitB6 = refRow.getVitaminB6Mg();
        double vitB7 = refRow.getVitaminB7Mcg();
        double vitB9 = hasPcos || hasFolateDeficiency ? Math.max(refRow.getVitaminB9Mcg(), 400.0) : refRow.getVitaminB9Mcg();
        double vitB12 = hasB12Deficiency ? 500.0 : refRow.getVitaminB12Mcg();
        double vitC = hasIronDeficiency ? Math.max(refRow.getVitaminCMg(), 120.0) : refRow.getVitaminCMg();
        double vitD = hasVitDDeficiency ? 50.0 : refRow.getVitaminDMcg();
        double vitE = refRow.getVitaminEMg();
        double vitK = refRow.getVitaminKMcg();

        double calcium = hasCalciumDeficiency ? Math.max(refRow.getCalciumMg(), 1200.0) : refRow.getCalciumMg();
        double iron = hasIronDeficiency ? Math.min(45.0, refRow.getIronMg() + 10.0) : refRow.getIronMg();
        double magnesium = refRow.getMagnesiumMg();
        double zinc = hasZincDeficiency ? Math.max(refRow.getZincMg(), 20.0) : refRow.getZincMg();
        double potassium = hasCkd ? Math.min(refRow.getPotassiumMg(), 2200.0) : refRow.getPotassiumMg();
        double sodium = (hasHypertension || hasCkd) ? Math.min(refRow.getSodiumMg(), 1500.0) : refRow.getSodiumMg();
        double phosphorus = hasCkd ? Math.min(refRow.getPhosphorusMg(), 700.0) : refRow.getPhosphorusMg();
        double selenium = refRow.getSeleniumMcg();
        double iodine = refRow.getIodineMcg();
        double copper = refRow.getCopperMg();

        double omega3 = (hasHyperlipidemia || hasPcos || hasDiabetes) ? 1.6 : 1.2;

        // 7. Clinical Rationale
        StringBuilder rationale = new StringBuilder();
        rationale.append("Precision Target (").append(icmrReferenceService.getVersion())
                 .append(" • Row ").append(refRow.getRowId()).append("): ")
                 .append((int) targetCal).append(" kcal/day (BMR: ")
                 .append(Math.round(bmr)).append(" kcal, TDEE: ").append(Math.round(tdee)).append(" kcal). ");
        if (hasCkd) {
            rationale.append("Renal protocol active: Protein capped at 0.8 g/kg; phosphorus (<")
                     .append((int) phosphorus).append("mg) and potassium (")
                     .append((int) potassium).append("mg) controlled. ");
        } else if (hasDiabetes || hasPcos) {
            rationale.append("Glycemic control: Complex low-GI carbs paired with soluble fiber (")
                     .append((int) fiberG).append("g). ");
        }
        if (hasHypertension) {
            rationale.append("DASH protocol: Sodium restricted (<").append((int) sodium).append("mg). ");
        }
        if (hasVitDDeficiency) rationale.append("Vitamin D3 repletion active (").append((int) vitD).append(" mcg/day). ");
        if (hasB12Deficiency) rationale.append("Vitamin B12 repletion active (").append((int) vitB12).append(" mcg/day). ");
        if (hasIronDeficiency) rationale.append("Iron bioavailability pairing active (").append((int) iron).append(" mg/day + Vit C). ");

        List<String> abnormalFlags = new ArrayList<>();
        if (hasHypertension) abnormalFlags.add("Elevated Blood Pressure: DASH sodium ceiling applied");
        if (hasDiabetes) abnormalFlags.add("Glycemic Management: Low-GI carbohydrates & 0g added sugar enforced");
        if (hasCkd) abnormalFlags.add("Renal Impairment: Protein, sodium, potassium & phosphorus ceilings applied");
        if (hasVitDDeficiency) abnormalFlags.add("Active Vitamin D3 Insufficiency / Deficiency");
        if (hasB12Deficiency) abnormalFlags.add("Active Vitamin B12 Deficiency");
        if (hasIronDeficiency) abnormalFlags.add("Active Iron / Ferritin Deficiency");

        List<String> dataGaps = new ArrayList<>();
        if (deficiencies.isEmpty()) {
            dataGaps.add("No abnormal confirmed blood biomarkers recorded yet; trace micronutrients require lab or composition data.");
        }
        if (req.getActivityLevel() == ActivityLevel.SEDENTARY) {
            dataGaps.add("Low baseline physical activity reported.");
        }

        double roundedCal = (double) Math.round(targetCal);
        List<NutrientDetailDto> breakdown = buildBreakdown(
            refRow, roundedCal, proteinG, carbsG, fatG, satFatMax, mufaG, pufaG,
            fiberG, addedSugarG, waterMl, omega3,
            vitA, vitB1, vitB2, vitB3, vitB5, vitB6, vitB7, vitB9, vitB12, vitC, vitD, vitE, vitK,
            calcium, iron, magnesium, zinc, potassium, sodium, phosphorus, selenium, iodine, copper
        );

        RequirementResponse resp = new RequirementResponse();
        resp.setBmr(Math.round(bmr * 10.0) / 10.0);
        resp.setTdee(Math.round(tdee * 10.0) / 10.0);
        resp.setCaloriesTarget(roundedCal);
        resp.setProteinGTarget(proteinG);
        resp.setCarbsGTarget(carbsG);
        resp.setFatGTarget(fatG);
        resp.setFiberGTarget(fiberG);
        resp.setWaterMlTarget(waterMl);
        resp.setCalculationMethod((useHarrisBenedict ? "Harris-Benedict" : "Mifflin-St Jeor") + " + " + icmrReferenceService.getVersion());
        resp.setReferenceVersion(icmrReferenceService.getVersion());
        resp.setReferenceRowId(refRow.getRowId());
        resp.setLifeStageApplied(refRow.getLifeStage());
        resp.setNotes(rationale.toString());
        resp.setActive(true);

        resp.setSaturatedFatGTarget(satFatMax);
        resp.setMonounsaturatedFatGTarget(mufaG);
        resp.setPolyunsaturatedFatGTarget(pufaG);
        resp.setAddedSugarGTarget(addedSugarG);

        resp.setVitaminA(vitA); resp.setVitaminB1(vitB1); resp.setVitaminB2(vitB2); resp.setVitaminB3(vitB3);
        resp.setVitaminB5(vitB5); resp.setVitaminB6(vitB6); resp.setVitaminB7(vitB7); resp.setVitaminB9(vitB9);
        resp.setVitaminB12(vitB12); resp.setVitaminC(vitC); resp.setVitaminD(vitD); resp.setVitaminE(vitE);
        resp.setVitaminK(vitK);

        resp.setCalcium(calcium); resp.setIron(iron); resp.setMagnesium(magnesium); resp.setZinc(zinc);
        resp.setPotassium(potassium); resp.setSodium(sodium); resp.setPhosphorus(phosphorus);
        resp.setSelenium(selenium); resp.setIodine(iodine); resp.setCopper(copper);
        resp.setOmega3GTarget(omega3);

        resp.setNutrientBreakdown(breakdown);
        resp.setClinicalRationale(rationale.toString());
        resp.setIdentifiedDeficiencies(deficiencies);
        resp.setDataGaps(dataGaps);
        resp.setAbnormalFlags(abnormalFlags);
        resp.setClinicalAssumptions(clinicalAssumptions);
        resp.setFormulaUsed((useHarrisBenedict ? "Harris-Benedict" : "Mifflin-St Jeor") + " BMR + Activity TDEE + " + icmrReferenceService.getVersion());
        resp.setInputSummary(String.format("Age=%dyr, Sex=%s, Weight=%.1fkg, Height=%.1fcm, Activity=%s, Goal=%s",
            age, req.getGender(), weight, height, req.getActivityLevel(), goal));
        resp.setSodiumMgTarget(sodium);
        resp.setCriticalInputsComplete(true);
        resp.setMissingCriticalInputs(List.of());
        resp.setRequiresDietitianApproval(true);
        return resp;
    }

    private List<NutrientDetailDto> buildBreakdown(
            ReferenceRow r,
            double cal, double pro, double carb, double fat, double satFat, double mufa, double pufa,
            double fiber, double sugar, double waterMl, double omega3,
            double vitA, double vitB1, double vitB2, double vitB3, double vitB5, double vitB6,
            double vitB7, double vitB9, double vitB12, double vitC, double vitD, double vitE, double vitK,
            double ca, double fe, double mg, double zn, double k, double na, double p,
            double se, double i, double cu
    ) {
        List<NutrientDetailDto> list = new ArrayList<>();
        // Macros
        list.add(item("calories", "Total Energy", "MACRO", "kcal", r.getEnergyBaselineKcal(), cal, false,
            "Fuels basal organ metabolism and daily physical expenditure.", "Whole grains, pulses, millets, nuts, dairy"));
        list.add(item("protein", "Protein", "MACRO", "g", r.getProteinBaselineG(), pro, false,
            "Supports lean muscle repair, enzyme structure, and satiety.", "Moong dal, paneer, dahi, eggs, soya, chana"));
        list.add(item("carbs", "Total Carbohydrates", "MACRO", "g", r.getCarbsBaselineG(), carb, false,
            "Primary brain and muscular glucose fuel via slow-digesting complex grains.", "Ragi, jowar, bajra, whole wheat atta, unpolished rice"));
        list.add(item("fat", "Total Fats", "MACRO", "g", r.getFatBaselineG(), fat, false,
            "Hormone synthesis and absorption of fat-soluble vitamins A, D, E, K.", "Cold-pressed mustard/groundnut oil, nuts, seeds"));
        list.add(item("satFat", "Saturated Fatty Acids", "MACRO", "g", 17.0, satFat, true,
            "Strict ceiling (<6-8% of energy) to protect arterial LDL cholesterol.", "Limit ghee, butter, malai, coconut cream"));
        list.add(item("mufa", "MUFA (Monounsaturated)", "MACRO", "g", 18.0, mufa, false,
            "Supports HDL balance and vascular endothelial function.", "Groundnut oil, mustard oil, almonds, til"));
        list.add(item("pufa", "PUFA (Polyunsaturated)", "MACRO", "g", 12.0, pufa, false,
            "Essential omega-3 and omega-6 precursors for cell membranes.", "Walnuts, flaxseeds (alsi), sunflower seeds"));
        list.add(item("fiber", "Dietary Fibre", "MACRO", "g", r.getFiberG(), fiber, false,
            "Feeds gut microbiome SCFA bacteria and moderates blood glucose spikes.", "Whole dals, methi, palak, guava, isabgol, millets"));
        list.add(item("freeSugar", "Added / Free Sugars", "MACRO", "g", 25.0, sugar, true,
            "Minimized to prevent postprandial hyperglycemia and triglycerides.", "Replace refined sugar with whole seasonal fruit"));
        list.add(item("water", "Hydration", "MACRO", "ml", 2800.0, waterMl, false,
            "Renal solute clearance and metabolic thermoregulation.", "Plain water, jeera water, buttermilk (chaas)"));
        list.add(item("omega3", "Omega-3 Fatty Acids", "MACRO", "g", 1.2, omega3, false,
            "Anti-inflammatory lipid mediators for cardiac and cognitive health.", "Ground flaxseed, chia, walnuts, fatty fish"));

        // 13 Vitamins
        list.add(item("vitaminA", "Vitamin A", "VITAMIN", "mcg RAE", r.getVitaminAMcg(), vitA, false,
            "Retinal vision, mucosal barrier, and innate immune defense.", "Carrots, spinach, papaya, methi, amaranth"));
        list.add(item("vitaminB1", "Vitamin B1 (Thiamine)", "VITAMIN", "mg", r.getVitaminB1Mg(), vitB1, false,
            "Carbohydrate decarboxylation and nerve conduction.", "Whole wheat atta, brown rice, peanuts, pulses"));
        list.add(item("vitaminB2", "Vitamin B2 (Riboflavin)", "VITAMIN", "mg", r.getVitaminB2Mg(), vitB2, false,
            "Mitochondrial electron transport (FAD/FMN) energy yield.", "Dahi/curd, paneer, almonds, eggs"));
        list.add(item("vitaminB3", "Vitamin B3 (Niacin)", "VITAMIN", "mg", r.getVitaminB3Mg(), vitB3, false,
            "NAD/NADP cellular redox metabolism.", "Roasted peanuts, moong dal, whole grains, mushrooms"));
        list.add(item("vitaminB5", "Vitamin B5 (Pantothenic Acid)", "VITAMIN", "mg", r.getVitaminB5Mg(), vitB5, false,
            "Coenzyme A synthesis and fatty acid oxidation.", "Sprouted pulses, whole eggs, sunflower seeds"));
        list.add(item("vitaminB6", "Vitamin B6 (Pyridoxine)", "VITAMIN", "mg", r.getVitaminB6Mg(), vitB6, false,
            "Amino acid transamination and neurotransmitter synthesis.", "Kala chana, banana, oats, potatoes"));
        list.add(item("vitaminB7", "Vitamin B7 (Biotin)", "VITAMIN", "mcg", r.getVitaminB7Mcg(), vitB7, false,
            "Gluconeogenesis and keratin structural health.", "Walnuts, soybeans, oats, cooked egg yolk"));
        list.add(item("vitaminB9", "Vitamin B9 (Folate)", "VITAMIN", "mcg", r.getVitaminB9Mcg(), vitB9, false,
            "DNA synthesis and red blood cell maturation.", "Methi leaves, palak, rajma, chana dal"));
        list.add(item("vitaminB12", "Vitamin B12 (Cobalamin)", "VITAMIN", "mcg", r.getVitaminB12Mcg(), vitB12, false,
            "Myelin nerve sheath preservation and megaloblastic anemia prevention.", "Curd, paneer, milk, eggs, fortified cereals"));
        list.add(item("vitaminC", "Vitamin C", "VITAMIN", "mg", r.getVitaminCMg(), vitC, false,
            "Collagen synthesis and non-heme iron absorption enhancer.", "Amla, lemon, guava, bell peppers"));
        list.add(item("vitaminD", "Vitamin D", "VITAMIN", "mcg", r.getVitaminDMcg(), vitD, false,
            "Intestinal calcium absorption, bone density, and immune modulation.", "Morning sunlight, UV mushrooms, fortified milk"));
        list.add(item("vitaminE", "Vitamin E", "VITAMIN", "mg", r.getVitaminEMg(), vitE, false,
            "Lipid membrane antioxidant protection.", "Almonds, sunflower seeds, mustard oil"));
        list.add(item("vitaminK", "Vitamin K", "VITAMIN", "mcg", r.getVitaminKMcg(), vitK, false,
            "Coagulation factors and bone osteocalcin activation.", "Sarson ka saag, spinach, coriander, greens"));

        // 10 Minerals
        list.add(item("calcium", "Calcium", "MINERAL", "mg", r.getCalciumMg(), ca, false,
            "Bone mineral matrix, cardiac rhythm, and neuromuscular contraction.", "Ragi, safed til (sesame), curd, paneer"));
        list.add(item("iron", "Iron", "MINERAL", "mg", r.getIronMg(), fe, false,
            "Hemoglobin oxygen transport and cellular respiration.", "Bajra, moringa leaves, rajma, soaked black raisins"));
        list.add(item("magnesium", "Magnesium", "MINERAL", "mg", r.getMagnesiumMg(), mg, false,
            "ATP enzymatic cofactor, insulin sensitivity, and vascular tone.", "Pumpkin seeds, spinach, cashews, ragi"));
        list.add(item("zinc", "Zinc", "MINERAL", "mg", r.getZincMg(), zn, false,
            "Immune T-cell function, wound repair, and thyroid conversion.", "Kabuli chana, pumpkin seeds, masoor dal"));
        list.add(item("potassium", "Potassium", "MINERAL", "mg", r.getPotassiumMg(), k, false,
            "Blood pressure modulation and intracellular fluid balance.", "Coconut water, banana, sweet potato, greens"));
        list.add(item("sodium", "Sodium (Upper Limit)", "MINERAL", "mg", r.getSodiumMg(), na, true,
            "Osmotic fluid balance; keep under limit for hypertension/CKD.", "Measured sendha namak / iodized salt; avoid pickles"));
        list.add(item("phosphorus", "Phosphorus", "MINERAL", "mg", r.getPhosphorusMg(), p, false,
            "ATP energy transfer and hydroxyapatite bone structure.", "Toor dal, moong dal, paneer, whole wheat"));
        list.add(item("selenium", "Selenium", "MINERAL", "mcg", r.getSeleniumMcg(), se, false,
            "Glutathione peroxidase antioxidant defense and thyroid deiodinase.", "Mushrooms, sunflower seeds, whole wheat, eggs"));
        list.add(item("iodine", "Iodine", "MINERAL", "mcg", r.getIodineMcg(), i, false,
            "Essential constituent of thyroid hormones T3 & T4.", "Iodized salt, dairy curd, seaweed"));
        list.add(item("copper", "Copper", "MINERAL", "mg", r.getCopperMg(), cu, false,
            "Iron mobilization and connective tissue crosslinking.", "Cashews, sesame seeds, rajma, whole grains"));
        return list;
    }

    private NutrientDetailDto item(
            String key, String name, String cat, String unit,
            double refVal, double target, boolean ceiling, String why, String sources
    ) {
        return NutrientDetailDto.builder()
            .key(key)
            .name(name)
            .category(cat)
            .unit(unit)
            .referenceValue(Math.round(refVal * 100.0) / 100.0)
            .patientTarget(Math.round(target * 100.0) / 100.0)
            .estimatedActual(null)
            .status("INSUFFICIENT_DATA")
            .whyItMatters(why)
            .foodSources(sources)
            .ceiling(ceiling)
            .build();
    }
}
