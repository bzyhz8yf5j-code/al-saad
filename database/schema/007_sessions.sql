-- ==========================================================
-- Al-Saad Platform
-- Database Schema
-- Version : DB-1.0
-- Table   : sessions
-- Status  : Approved
-- ==========================================================

CREATE TABLE sessions (

    id UUID PRIMARY KEY,

    public_id VARCHAR(20) NOT NULL UNIQUE,

    user_id UUID NOT NULL,

    device_id UUID,

    ip_address VARCHAR(45) NOT NULL,

    user_agent TEXT NOT NULL,

    access_token TEXT NOT NULL,

    refresh_token TEXT NOT NULL,

    expires_at TIMESTAMP NOT NULL,

    last_activity_at TIMESTAMP NOT NULL,

    revoked_at TIMESTAMP,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_sessions_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE

);

CREATE INDEX idx_sessions_user
ON sessions(user_id);

CREATE INDEX idx_sessions_expires
ON sessions(expires_at);

CREATE INDEX idx_sessions_last_activity
ON sessions(last_activity_at);