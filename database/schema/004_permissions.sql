-- ==========================================================
-- Al-Saad Platform
-- Database Schema
-- Version : DB-1.0
-- Table   : permissions
-- Status  : Approved
-- ==========================================================

CREATE TABLE permissions (

    id UUID PRIMARY KEY,

    public_id VARCHAR(20) NOT NULL UNIQUE,

    name VARCHAR(100) NOT NULL,

    code VARCHAR(100) NOT NULL UNIQUE,

    description TEXT,

    module VARCHAR(100) NOT NULL,

    status SMALLINT NOT NULL DEFAULT 1,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP

);

CREATE INDEX idx_permissions_name
ON permissions(name);

CREATE INDEX idx_permissions_code
ON permissions(code);

CREATE INDEX idx_permissions_module
ON permissions(module);

CREATE INDEX idx_permissions_status
ON permissions(status);