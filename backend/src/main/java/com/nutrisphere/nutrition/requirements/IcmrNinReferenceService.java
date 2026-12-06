package com.nutrisphere.nutrition.requirements;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nutrisphere.common.enums.Gender;
import lombok.Data;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.InputStream;
import java.util.List;

@Service
public class IcmrNinReferenceService {

    private final ReferenceDataset dataset;

    public IcmrNinReferenceService() {
        this(new ObjectMapper());
    }

    public IcmrNinReferenceService(ObjectMapper mapper) {
        try (InputStream in = new ClassPathResource("nutrition/icmr_nin_2020_rda.json").getInputStream()) {
            this.dataset = mapper.readValue(in, ReferenceDataset.class);
            if (this.dataset == null || this.dataset.getRows() == null || this.dataset.getRows().isEmpty()) {
                throw new IllegalStateException("ICMR-NIN 2020 reference dataset is empty");
            }
        } catch (Exception e) {
            throw new IllegalStateException("Failed to load versioned ICMR-NIN 2020 reference dataset", e);
        }
    }

    public String getVersion() {
        return dataset.getVersion();
    }

    public String getSource() {
        return dataset.getSource();
    }

    public List<ReferenceRow> getAllRows() {
        return dataset.getRows();
    }

    public ReferenceRow lookup(Integer ageYears, Gender gender, String lifeStage) {
        int age = ageYears != null && ageYears > 0 ? ageYears : 28;
        String sex = (gender != null ? gender.name() : "FEMALE").toUpperCase();
        String requestedStage = lifeStage != null ? lifeStage.trim().toUpperCase() : "";

        // Pregnancy & lactation rows override standard age/sex brackets when applicable
        if ("FEMALE".equals(sex) && ("PREGNANCY".equals(requestedStage) || requestedStage.startsWith("LACTATION"))) {
            for (ReferenceRow row : dataset.getRows()) {
                if (requestedStage.equalsIgnoreCase(row.getLifeStage())) {
                    return row;
                }
            }
        }

        // Exact age + sex or sex=ANY match (non-obstetric)
        // If gender is OTHER, pair against adult/adolescent/elderly age bracket using FEMALE baseline (never fall back to CHILD_1_3)
        String effectiveLookupSex = "OTHER".equals(sex) ? "FEMALE" : sex;
        for (ReferenceRow row : dataset.getRows()) {
            String rowStage = row.getLifeStage() != null ? row.getLifeStage().toUpperCase() : "";
            if ("PREGNANCY".equals(rowStage) || rowStage.startsWith("LACTATION")) continue;
            boolean sexMatches = "ANY".equalsIgnoreCase(row.getSex()) || effectiveLookupSex.equalsIgnoreCase(row.getSex());
            if (sexMatches && age >= row.getAgeMin() && age <= row.getAgeMax()) {
                return row;
            }
        }

        // Fallback to adult matching sex (or adult female when OTHER)
        for (ReferenceRow row : dataset.getRows()) {
            if ("ADULT".equalsIgnoreCase(row.getLifeStage()) && effectiveLookupSex.equalsIgnoreCase(row.getSex())) {
                return row;
            }
        }
        return dataset.getRows().get(0);
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class ReferenceDataset {
        private String version;
        private String source;
        private List<ReferenceRow> rows;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class ReferenceRow {
        private String rowId;
        private String lifeStage;
        private String sex;
        private int ageMin;
        private int ageMax;
        private double energyBaselineKcal;
        private double proteinBaselineG;
        private double carbsBaselineG;
        private double fatBaselineG;
        private double fiberG;
        private double calciumMg;
        private double ironMg;
        private double magnesiumMg;
        private double zincMg;
        private double iodineMcg;
        private double seleniumMcg;
        private double copperMg;
        private double potassiumMg;
        private double sodiumMg;
        private double phosphorusMg;
        private double vitaminAMcg;
        private double vitaminB1Mg;
        private double vitaminB2Mg;
        private double vitaminB3Mg;
        private double vitaminB5Mg;
        private double vitaminB6Mg;
        private double vitaminB7Mcg;
        private double vitaminB9Mcg;
        private double vitaminB12Mcg;
        private double vitaminCMg;
        private double vitaminDMcg;
        private double vitaminEMg;
        private double vitaminKMcg;
    }
}
