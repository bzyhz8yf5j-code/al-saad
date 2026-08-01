-- =====================================================
-- Al-Saad Platform
-- DB-1.0
-- File: 001_users.sql
-- Description: Create users table
-- Database: PostgreSQL
-- =====================================================

CREATE TABLE users (
    id UUID PRIMARY KEY,
    public_id VARCHAR(20) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(30),
    password_hash TEXT NOT NULL,
    status SMALLINT NOT NULL DEFAULT 1,
    email_verified_at TIMESTAMP NULL,
    phone_verified_at TIMESTAMP NULL,
    last_login_at TIMESTAMP NULL,
    tenant_id UUID NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    created_by UUID NULL,
    updated_by UUID NULL,
    version INTEGER NOT NULL DEFAULT 1
);

-- =====================================================
-- Indexes
-- =====================================================

CREATE INDEX idx_users_email ON users(email);

CREATE INDEX idx_users_phone ON users(phone);

CREATE INDEX idx_users_status ON users(status);

CREATE INDEX idx_users_created_at ON users(created_at);

CREATE INDEX idx_users_tenant_id ON users(tenant_id);

-- =====================================================
-- Comments
-- =====================================================

COMMENT ON TABLE users IS 'All user accounts in Al-Saad platform';

COMMENT ON COLUMN users.id IS 'Primary Key (UUID v7)';

COMMENT ON COLUMN users.public_id IS 'Public identifier such as USR-000001';

COMMENT ON COLUMN users.password_hash IS 'Encrypted password hash';

COMMENT ON COLUMN users.status IS 'Account status';

COMMENT ON COLUMN users.deleted_at IS 'Soft delete timestamp';

COMMENT ON COLUMN users.version IS 'Record version for optimistic locking';
