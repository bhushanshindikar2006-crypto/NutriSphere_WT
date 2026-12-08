-- =========================================================================
-- V25: Unified Patient Health Assessment, Resumable AI Diet Plan Batches,
--      Complete Profile/Lifestyle Fields & Lab Correction Provenance
-- =========================================================================

ALTER TABLE patient_profiles
    ADD COLUMN diabetes_type VARCHAR(80) NULL,
    ADD COLUMN regional_food_preferences VARCHAR(255) NULL,
    ADD COLUMN foods_liked VARCHAR(500) NULL,
    ADD COLUMN foods_disliked VARCHAR(500) NULL,
    ADD COLUMN sleep_routine VARCHAR(255) NULL,
    ADD COLUMN work_schedule VARCHAR(255) NULL,
    ADD COLUMN cooking_preferences VARCHAR(255) NULL;

ALTER TABLE laboratory_values
    ADD COLUMN original_extracted_value VARCHAR(255) NULL,
    ADD COLUMN corrected_by_user_id BIGINT NULL,
    ADD COLUMN corrected_at DATETIME(6) NULL;

CREATE TABLE IF NOT EXISTS patient_health_assessments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    patient_user_id BIGINT NOT NULL,
    assessed_by_user_id BIGINT NULL,
    assessment_status VARCHAR(40) NOT NULL DEFAULT 'COMPLETE',
    profile_complete TINYINT(1) NOT NULL DEFAULT 0,
    ready_for_diet_plan TINYINT(1) NOT NULL DEFAULT 0,
    patient_health_summary TEXT NULL,
    confirmed_conditions_json TEXT NULL,
    relevant_lab_findings_json TEXT NULL,
    nutritional_concerns_json TEXT NULL,
    known_allergies_json TEXT NULL,
    dietary_restrictions_json TEXT NULL,
    recommended_categories_json TEXT NULL,
    caution_categories_json TEXT NULL,
    missing_information_json TEXT NULL,
    clinician_review_items_json TEXT NULL,
    conflict_alerts_json TEXT NULL,
    requirements_json TEXT NULL,
    source_snapshot_json TEXT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_pha_patient_user FOREIGN KEY (patient_user_id) REFERENCES users(id),
    INDEX idx_pha_patient_created (patient_user_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE diet_plans
    ADD COLUMN days_generated INT NOT NULL DEFAULT 0,
    ADD COLUMN total_days INT NOT NULL DEFAULT 30,
    ADD COLUMN current_batch INT NOT NULL DEFAULT 0,
    ADD COLUMN last_generation_error TEXT NULL,
    ADD COLUMN generation_mode VARCHAR(30) NOT NULL DEFAULT 'AI',
    ADD COLUMN assessment_id BIGINT NULL;

UPDATE diet_plans dp
SET days_generated = (
        SELECT COUNT(DISTINCT m.plan_date)
        FROM diet_plan_meals m
        WHERE m.diet_plan_id = dp.id
    ),
    total_days = GREATEST(1, COALESCE(DATEDIFF(dp.end_date, dp.start_date) + 1, 30)),
    generation_mode = CASE
        WHEN dp.generation_source = 'AI' THEN 'AI'
        ELSE 'RULE_BASED'
    END;

ALTER TABLE diet_plan_meals
    ADD COLUMN estimated_calories DOUBLE NULL,
    ADD COLUMN clinical_suitability_explanation VARCHAR(500) NULL;

CREATE INDEX idx_chat_clinician_created ON chat_messages (clinician_user_id, created_at);
