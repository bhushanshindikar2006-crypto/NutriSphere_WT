-- V19: Add generation_source and validation_report to diet_plans
ALTER TABLE diet_plans
    ADD COLUMN generation_source VARCHAR(30) NOT NULL DEFAULT 'RULE_BASED' AFTER generation_provider,
    ADD COLUMN validation_report TEXT NULL AFTER generation_source;

UPDATE diet_plans
SET generation_source = 'AI'
WHERE generation_provider IS NOT NULL
  AND LOWER(generation_provider) NOT IN ('rule-based', 'rule-based-catalog', 'catalog', 'manual')
  AND LOWER(COALESCE(generation_model, '')) NOT LIKE '%catalog%';
