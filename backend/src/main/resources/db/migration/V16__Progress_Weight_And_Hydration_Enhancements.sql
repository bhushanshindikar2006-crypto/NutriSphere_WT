-- V16: Add target_weight_kg to patient_profiles for clinician-defined target weight tracking
ALTER TABLE patient_profiles ADD COLUMN target_weight_kg DOUBLE NULL;

