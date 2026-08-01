-- ============================================================
-- Al-Saad Platform
-- Database Schema
-- Version : DB-2.0
-- Table   : quran_surahs
-- Status  : Approved
-- ============================================================

CREATE TABLE quran_surahs (

    id UUID PRIMARY KEY,

    public_id VARCHAR(20) NOT NULL UNIQUE,

    number SMALLINT NOT NULL UNIQUE,

    name_ar VARCHAR(100) NOT NULL,

    name_en VARCHAR(100),

    revelation_type VARCHAR(20) NOT NULL,

    verses_count SMALLINT NOT NULL,

    juz_start SMALLINT,

    hizb_start SMALLINT,

    page_start SMALLINT,

    page_end SMALLINT,

    bismillah BOOLEAN NOT NULL DEFAULT TRUE,

    status SMALLINT NOT NULL DEFAULT 1,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP

);

CREATE INDEX idx_surahs_number
ON quran_surahs(number);

CREATE INDEX idx_surahs_name_ar
ON quran_surahs(name_ar);

CREATE INDEX idx_surahs_status
ON quran_surahs(status);