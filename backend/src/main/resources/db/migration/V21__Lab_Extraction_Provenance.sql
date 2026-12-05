ALTER TABLE laboratory_reports
    ADD COLUMN extracted_raw_text TEXT NULL,
    ADD COLUMN extraction_method VARCHAR(40) NULL,
    ADD COLUMN extraction_status VARCHAR(40) NULL;

ALTER TABLE laboratory_values
    ADD COLUMN extraction_method VARCHAR(40) NULL,
    ADD COLUMN confidence_score DOUBLE NULL,
    ADD COLUMN raw_extracted_label VARCHAR(255) NULL;
