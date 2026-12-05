ALTER TABLE users
    ADD COLUMN totp_secret VARCHAR(64) NULL,
    ADD COLUMN totp_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN deleted_at TIMESTAMP NULL,
    ADD COLUMN anonymized BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS user_consents (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    share_labs_with_doctor BOOLEAN NOT NULL DEFAULT TRUE,
    share_labs_with_dietitian BOOLEAN NOT NULL DEFAULT TRUE,
    share_logs_with_hotel BOOLEAN NOT NULL DEFAULT FALSE,
    allow_ai_processing BOOLEAN NOT NULL DEFAULT TRUE,
    allow_email_reminders BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_favorite_foods (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    food_item_id BIGINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_user_fav_food UNIQUE (user_id, food_item_id)
);

CREATE TABLE IF NOT EXISTS platform_configs (
    config_key VARCHAR(120) PRIMARY KEY,
    config_value TEXT NULL,
    description VARCHAR(500) NULL,
    updated_by_user_id BIGINT NULL,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO platform_configs (config_key, config_value, description) VALUES
    ('site.banner', 'Evidence-based Clinical Nutrition Platform (ICMR-NIN 2020 & IFCT 2017)', 'Global informational clinical disclaimer banner'),
    ('reminders.meal_time_enabled', 'true', 'Enable scheduled in-app and email meal reminders'),
    ('reminders.water_goal_ml_default', '2500', 'Default daily hydration reminder goal in ml'),
    ('reassessment.low_adherence_threshold_pct', '60', 'Adherence percentage below which dietitian reassessment triggers'),
    ('reassessment.weight_change_pct_threshold', '3.0', 'Weight shift percentage threshold for clinical reassessment');
