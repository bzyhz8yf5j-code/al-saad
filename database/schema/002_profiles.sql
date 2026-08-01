-- =====================================================
-- Al-Saad Platform
-- Database Schema
-- Version : DB-1.0
-- Table   : profiles
-- Status  : Approved
-- =====================================================

CREATE TABLE profiles (
    id UUID PRIMARY KEY,

    public_id VARCHAR(20) NOT NULL UNIQUE,

    user_id UUID NOT NULL UNIQUE,

    full_name VARCHAR(255) NOT NULL,

    display_name VARCHAR(255) NOT NULL,

    gender SMALLINT NOT NULL,

    birth_date DATE,

    country VARCHAR(100),

    city VARCHAR(100),

    avatar_path TEXT,

    biography TEXT,

    language VARCHAR(10) NOT NULL DEFAULT 'ar',

    timezone VARCHAR(100) NOT NULL DEFAULT 'Asia/Baghdad',

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_profiles_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);

CREATE INDEX idx_profiles_user
ON profiles(user_id);

CREATE INDEX idx_profiles_country
ON profiles(country);

CREATE INDEX idx_profiles_city
ON profiles(city);