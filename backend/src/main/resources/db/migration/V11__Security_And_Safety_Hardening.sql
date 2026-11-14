-- V11: Safety & Security Hardening
-- Task 1: Allow unassigned/null dietitian on initial plan creation, add approved_by, and create diet_plan_status_history
ALTER TABLE diet_plans MODIFY COLUMN dietitian_user_id BIGINT NULL;
ALTER TABLE diet_plans ADD COLUMN approved_by BIGINT NULL;

CREATE TABLE IF NOT EXISTS diet_plan_status_history (
    id BIGINT NOT NULL AUTO_INCREMENT,
    diet_plan_id BIGINT NOT NULL,
    from_status VARCHAR(50) NULL,
    to_status VARCHAR(50) NOT NULL,
    changed_by_user_id BIGINT NOT NULL,
    notes VARCHAR(2000) NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_dpsh_plan FOREIGN KEY (diet_plan_id) REFERENCES diet_plans (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Task 2: Add is_public flag to stored_files for explicit public asset allowlisting
ALTER TABLE stored_files ADD COLUMN is_public BOOLEAN NOT NULL DEFAULT FALSE;

