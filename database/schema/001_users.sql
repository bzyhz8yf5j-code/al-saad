-- =====================================================
-- Al-Saad Platform
-- Database Schema
-- Version : DB-1.0
-- Table   : users
-- Status  : Approved
-- =====================================================

CREATE TABLE users (
    id UUID PRIMARY KEY,

    public_id VARCHAR(20) NOT NULL UNIQUE,

    email VARCHAR(255) NOT NULL UNIQUE,

    phone VARCHAR(30),

    password_hash TEXT NOT NULL,

    status SMALLINT NOT NULL DEFAULT 1,

    email_verified_at TIMESTAMP,

    phone_verified_at TIMESTAMP,

    last_login_at TIMESTAMP,

    tenant_id UUID,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    deleted_at TIMESTAMP,

    created_by UUID,

    updated_by UUID,

    version INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX idx_users_email
ON users(email);

CREATE INDEX idx_users_phone
ON users(phone);

CREATE INDEX idx_users_status
ON users(status);