-- V17: Healthcare Team Messaging, Appointments, and Clinical Instructions

CREATE TABLE IF NOT EXISTS chat_messages (
    id BIGINT NOT NULL AUTO_INCREMENT,
    patient_user_id BIGINT NOT NULL,
    clinician_user_id BIGINT NOT NULL,
    sender_user_id BIGINT NOT NULL,
    recipient_user_id BIGINT NOT NULL,
    clinician_role VARCHAR(50) NOT NULL,
    content TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    read_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NULL,
    PRIMARY KEY (id),
    INDEX idx_chat_msg_scope (patient_user_id, clinician_user_id),
    INDEX idx_chat_msg_unread (recipient_user_id, is_read)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS appointments (
    id BIGINT NOT NULL AUTO_INCREMENT,
    patient_user_id BIGINT NOT NULL,
    clinician_user_id BIGINT NOT NULL,
    clinician_role VARCHAR(50) NOT NULL,
    appointment_date DATETIME(6) NOT NULL,
    appointment_type VARCHAR(100) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'UPCOMING',
    meeting_link VARCHAR(500) NULL,
    location VARCHAR(500) NULL,
    reason VARCHAR(1000) NULL,
    clinical_notes VARCHAR(2000) NULL,
    cancellation_reason VARCHAR(500) NULL,
    cancelled_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NULL,
    PRIMARY KEY (id),
    INDEX idx_appt_patient (patient_user_id, appointment_date),
    INDEX idx_appt_clinician (clinician_user_id, appointment_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS clinical_instructions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    patient_user_id BIGINT NOT NULL,
    author_user_id BIGINT NOT NULL,
    author_role VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL DEFAULT 'GENERAL',
    instruction_details TEXT NOT NULL,
    related_date DATE NULL,
    related_context VARCHAR(255) NULL,
    priority VARCHAR(50) NOT NULL DEFAULT 'NORMAL',
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NULL,
    PRIMARY KEY (id),
    INDEX idx_clin_inst_patient (patient_user_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

