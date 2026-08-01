-- ==========================================================
-- Al-Saad Platform
-- Database Schema
-- Version : DB-1.0
-- Table   : user_roles
-- Status  : Approved
-- ==========================================================

CREATE TABLE user_roles (

    id UUID PRIMARY KEY,

    public_id VARCHAR(20) NOT NULL UNIQUE,

    user_id UUID NOT NULL,

    role_id UUID NOT NULL,

    assigned_by UUID,

    assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    expires_at TIMESTAMP,

    status SMALLINT NOT NULL DEFAULT 1,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_user_roles_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_user_roles_role
        FOREIGN KEY (role_id)
        REFERENCES roles(id)
        ON DELETE CASCADE,

    CONSTRAINT uq_user_role
        UNIQUE(user_id, role_id)

);

CREATE INDEX idx_user_roles_user
ON user_roles(user_id);

CREATE INDEX idx_user_roles_role
ON user_roles(role_id);

CREATE INDEX idx_user_roles_status
ON user_roles(status);