-- ==========================================================
-- Al-Saad Platform
-- Database Schema
-- Version : DB-1.0
-- Table   : audit_logs
-- Status  : Approved
-- ==========================================================

CREATE TABLE audit_logs (

    id UUID PRIMARY KEY,

    public_id VARCHAR(20) NOT NULL UNIQUE,

    user_id UUID,

    module VARCHAR(100) NOT NULL,

    action VARCHAR(100) NOT NULL,

    entity VARCHAR(100) NOT NULL,

    entity_id UUID,

    old_values JSONB,

    new_values JSONB,

    ip_address VARCHAR(45),

    user_agent TEXT,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_audit_logs_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE SET NULL

);

CREATE INDEX idx_audit_logs_user
ON audit_logs(user_id);

CREATE INDEX idx_audit_logs_module
ON audit_logs(module);

CREATE INDEX idx_audit_logs_action
ON audit_logs(action);

CREATE INDEX idx_audit_logs_created
ON audit_logs(created_at);