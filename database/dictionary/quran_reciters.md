# Quran Reciters

## Table
quran_reciters

## Description
Stores all approved Quran reciters used by Al-Saad.

## Columns

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| public_id | VARCHAR(20) | Public identifier |
| name_ar | VARCHAR(150) | Arabic name |
| name_en | VARCHAR(150) | English name |
| country | VARCHAR(100) | Country |
| narration | VARCHAR(50) | Hafs, Warsh, etc. |
| image_url | TEXT | Optional image |
| is_active | BOOLEAN | Active status |
| created_at | TIMESTAMP | Creation date |
| updated_at | TIMESTAMP | Last update |

## Indexes

- public_id
- name_ar
- narration
- is_active