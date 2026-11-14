-- V12: Date-Based Diet Calendar, Real AI Generation Metadata & Meal Tracking
-- Supports actual calendar dates, AI model provenance, and meal adherence tracking

-- 1. Extend diet_plans table
ALTER TABLE diet_plans
    ADD COLUMN generation_model VARCHAR(100) NULL AFTER notes,
    ADD COLUMN generation_provider VARCHAR(50) NULL AFTER generation_model,
    ADD COLUMN version INT NOT NULL DEFAULT 1 AFTER generation_provider,
    ADD COLUMN batch_status VARCHAR(50) NOT NULL DEFAULT 'COMPLETED' AFTER version,
    ADD COLUMN failed_dates TEXT NULL AFTER batch_status;

-- 2. Extend diet_plan_meals table with exact calendar date and tracking status
ALTER TABLE diet_plan_meals
    ADD COLUMN plan_date DATE NULL AFTER scheduled_time,
    ADD COLUMN cooking_instructions TEXT NULL AFTER notes,
    ADD COLUMN tracking_status VARCHAR(50) NOT NULL DEFAULT 'PENDING' AFTER cooking_instructions,
    ADD COLUMN is_eaten BOOLEAN NOT NULL DEFAULT FALSE AFTER tracking_status,
    ADD COLUMN actual_food VARCHAR(255) NULL AFTER is_eaten,
    ADD COLUMN deviation_reason VARCHAR(500) NULL AFTER actual_food,
    ADD COLUMN is_reviewed_by_dietitian BOOLEAN NOT NULL DEFAULT FALSE AFTER deviation_reason;

-- Backfill plan_date for existing meals if start_date exists on parent plan
UPDATE diet_plan_meals m
JOIN diet_plans p ON m.diet_plan_id = p.id
SET m.plan_date = DATE_ADD(COALESCE(p.start_date, CURDATE()), INTERVAL COALESCE(m.sort_order - 1, 0) DAY)
WHERE m.plan_date IS NULL AND p.start_date IS NOT NULL;

-- 3. Add index for fast date-based calendar queries
CREATE INDEX idx_diet_plan_meals_date ON diet_plan_meals (diet_plan_id, plan_date);

-- 4. Extend meal_items table with fiber, sodium and nutritional flags
ALTER TABLE meal_items
    ADD COLUMN fiber_g DOUBLE NULL AFTER fat_g,
    ADD COLUMN sodium_mg DOUBLE NULL AFTER fiber_g,
    ADD COLUMN is_unmatched_ingredient BOOLEAN NOT NULL DEFAULT FALSE AFTER notes;

