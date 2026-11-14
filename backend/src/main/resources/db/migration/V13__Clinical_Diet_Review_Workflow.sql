-- V13: Clinical Diet Review & Approval Workflow
-- Centralized review lifecycle for Patients, Doctors, and Dietitians

-- 0. Ensure status column in diet_plans supports new statuses (PENDING_REVIEW, UNDER_REVIEW, CHANGES_REQUESTED)
ALTER TABLE diet_plans MODIFY COLUMN status VARCHAR(50) NOT NULL;

-- 1. Extend diet_plans table with clinical review metadata
ALTER TABLE diet_plans
    ADD COLUMN approved_by_role VARCHAR(50) NULL AFTER approved_by,
    ADD COLUMN approved_by_name VARCHAR(150) NULL AFTER approved_by_role,
    ADD COLUMN review_comments TEXT NULL AFTER approved_by_name,
    ADD COLUMN doctor_user_id BIGINT NULL AFTER dietitian_user_id,
    ADD COLUMN doctor_review_status VARCHAR(50) NULL AFTER review_comments,
    ADD COLUMN dietitian_review_status VARCHAR(50) NULL AFTER doctor_review_status,
    ADD COLUMN doctor_notes TEXT NULL AFTER dietitian_review_status,
    ADD COLUMN dietitian_notes TEXT NULL AFTER doctor_notes,
    ADD COLUMN parent_plan_id BIGINT NULL AFTER failed_dates;

-- 2. Extend diet_plan_status_history with audit details
ALTER TABLE diet_plan_status_history
    ADD COLUMN plan_version INT NOT NULL DEFAULT 1 AFTER diet_plan_id,
    ADD COLUMN changed_by_role VARCHAR(50) NULL AFTER changed_by_user_id,
    ADD COLUMN changed_by_name VARCHAR(150) NULL AFTER changed_by_role,
    ADD COLUMN action VARCHAR(50) NULL AFTER changed_by_name,
    ADD COLUMN review_comments TEXT NULL AFTER notes;

-- 3. Dedicated diet_plan_reviews table for multi-clinician review log
CREATE TABLE IF NOT EXISTS diet_plan_reviews (
    id BIGINT NOT NULL AUTO_INCREMENT,
    diet_plan_id BIGINT NOT NULL,
    plan_version INT NOT NULL DEFAULT 1,
    patient_user_id BIGINT NOT NULL,
    reviewer_user_id BIGINT NOT NULL,
    reviewer_role VARCHAR(50) NOT NULL,
    reviewer_name VARCHAR(150) NOT NULL,
    review_status VARCHAR(50) NOT NULL,
    comments TEXT NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_dpr_plan FOREIGN KEY (diet_plan_id) REFERENCES diet_plans (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE INDEX idx_dpr_plan_version ON diet_plan_reviews (diet_plan_id, plan_version);
CREATE INDEX idx_dpr_patient ON diet_plan_reviews (patient_user_id);

-- 4. Migrate existing legacy SUBMITTED statuses to standard PENDING_REVIEW
UPDATE diet_plans SET status = 'PENDING_REVIEW' WHERE status = 'SUBMITTED';
UPDATE diet_plan_status_history SET to_status = 'PENDING_REVIEW' WHERE to_status = 'SUBMITTED';
UPDATE diet_plan_status_history SET from_status = 'PENDING_REVIEW' WHERE from_status = 'SUBMITTED';
