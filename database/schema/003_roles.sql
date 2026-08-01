-- ============================================================
-- Al-Saad Platform
-- Database Schema
-- Version : DB-1.0
-- Table   : roles
-- Status  : Approved
-- ============================================================

CREATE TABLE roles (

    id UUID PRIMARY KEY,

    public_id VARCHAR(20) NOT NULL UNIQUE,

    name VARCHAR(100) NOT NULL,

    code VARCHAR(100) NOT NULL UNIQUE,

    description TEXT,

    is_system BOOLEAN NOT NULL DEFAULT TRUE,

    status SMALLINT NOT NULL DEFAULT 1,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP

);

CREATE INDEX idx_roles_name
ON roles(name);

CREATE INDEX idx_roles_code
ON roles(code);

CREATE INDEX idx_roles_status
ON roles(status);