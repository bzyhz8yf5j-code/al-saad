-- ==========================================================
-- Al-Saad Platform
-- Database Schema
-- Version : DB-1.0
-- Table   : notifications
-- Status  : Approved
-- ==========================================================

CREATE TABLE notifications (

    id UUID PRIMARY KEY,

    public_id VARCHAR(20) NOT NULL UNIQUE,

    user_id UUID NOT NULL,

    type VARCHAR(50) NOT NULL,

    title VARCHAR(255) NOT NULL,

    body TEXT NOT NULL,

    icon VARCHAR(255),

    action_url TEXT,

    is_read BOOLEAN NOT NULL DEFAULT FALSE,

    read_at TIMESTAMP,

    priority SMALLINT NOT NULL DEFAULT 1,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_notifications_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE

);

CREATE INDEX idx_notifications_user
ON notifications(user_id);

CREATE INDEX idx_notifications_read
ON notifications(is_read);

CREATE INDEX idx_notifications_created
ON notifications(created_at);

CREATE INDEX idx_notifications_priority
ON notifications(priority);