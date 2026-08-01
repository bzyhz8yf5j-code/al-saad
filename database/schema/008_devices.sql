-- ==========================================================
-- Al-Saad Platform
-- Database Schema
-- Version : DB-1.0
-- Table   : devices
-- Status  : Approved
-- ==========================================================

CREATE TABLE devices (

    id UUID PRIMARY KEY,

    public_id VARCHAR(20) NOT NULL UNIQUE,

    user_id UUID NOT NULL,

    device_name VARCHAR(255) NOT NULL,

    platform VARCHAR(50) NOT NULL,

    os_version VARCHAR(50),

    app_version VARCHAR(50),

    push_token TEXT,

    is_trusted BOOLEAN NOT NULL DEFAULT FALSE,

    last_seen_at TIMESTAMP NOT NULL,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_devices_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE

);

CREATE INDEX idx_devices_user
ON devices(user_id);

CREATE INDEX idx_devices_platform
ON devices(platform);

CREATE INDEX idx_devices_last_seen
ON devices(last_seen_at);