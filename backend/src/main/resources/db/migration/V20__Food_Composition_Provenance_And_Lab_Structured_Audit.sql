-- Phase D: Store source & version provenance for food composition rows and structured ranges for laboratory values.

ALTER TABLE food_items
    ADD COLUMN source_version VARCHAR(80) NOT NULL DEFAULT 'IFCT-2017-v1';

UPDATE food_items
SET source = 'IFCT_2017',
    source_version = 'IFCT-2017-v1'
WHERE source IS NULL OR source = 'LOCAL';

ALTER TABLE laboratory_values
    ADD COLUMN numeric_value DOUBLE NULL,
    ADD COLUMN ref_low DOUBLE NULL,
    ADD COLUMN ref_high DOUBLE NULL,
    ADD COLUMN abnormality_status VARCHAR(40) NULL,
    ADD COLUMN confirmed BOOLEAN NOT NULL DEFAULT TRUE;
