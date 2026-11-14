-- V14: Daily Meal Review, Clinical Notes & Approval Status
-- Supports day-by-day clinical review, approval, and instructions for patients

CREATE TABLE IF NOT EXISTS daily_meal_reviews (
    id BIGINT NOT NULL AUTO_INCREMENT,
    patient_user_id BIGINT NOT NULL,
    diet_plan_id BIGINT NULL,
    plan_date DATE NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    reviewer_user_id BIGINT NULL,
    reviewer_role VARCHAR(50) NULL,
    reviewer_name VARCHAR(150) NULL,
    clinical_notes TEXT NULL,
    reviewed_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_patient_date (patient_user_id, plan_date),
    CONSTRAINT fk_dmr_patient FOREIGN KEY (patient_user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE INDEX idx_dmr_patient_date ON daily_meal_reviews (patient_user_id, plan_date);
CREATE INDEX idx_dmr_status ON daily_meal_reviews (status);

CREATE TABLE IF NOT EXISTS daily_meal_review_history (
    id BIGINT NOT NULL AUTO_INCREMENT,
    daily_meal_review_id BIGINT NOT NULL,
    patient_user_id BIGINT NOT NULL,
    plan_date DATE NOT NULL,
    status VARCHAR(50) NOT NULL,
    reviewer_user_id BIGINT NOT NULL,
    reviewer_role VARCHAR(50) NOT NULL,
    reviewer_name VARCHAR(150) NOT NULL,
    clinical_notes TEXT NULL,
    action VARCHAR(50) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_dmrh_review FOREIGN KEY (daily_meal_review_id) REFERENCES daily_meal_reviews (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE INDEX idx_dmrh_review_id ON daily_meal_review_history (daily_meal_review_id);
CREATE INDEX idx_dmrh_patient_date ON daily_meal_review_history (patient_user_id, plan_date);

