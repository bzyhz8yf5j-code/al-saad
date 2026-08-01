# Data Dictionary

Module : Database
Version : DB-1.0
Table : profiles
Status : Approved

---

# Description

يحتوي هذا الجدول على البيانات الشخصية الخاصة بالمستخدم، ويفصلها عن بيانات تسجيل الدخول الموجودة في جدول users.

---

## Primary Key

id (UUID v7)

---

## Columns

| Column | Type | Required | Description |
|---------|------|----------|-------------|
| id | UUID | Yes | Primary Key |
| user_id | UUID | Yes | Owner User |
| full_name | VARCHAR(255) | Yes | Full Name |
| display_name | VARCHAR(255) | Yes | Display Name |
| gender | SMALLINT | Yes | Gender |
| birth_date | DATE | No | Date of Birth |
| country | VARCHAR(100) | No | Country |
| city | VARCHAR(100) | No | City |
| avatar_path | TEXT | No | Profile Image |
| biography | TEXT | No | User Biography |
| language | VARCHAR(10) | Yes | Preferred Language |
| timezone | VARCHAR(100) | Yes | Time Zone |
| created_at | TIMESTAMP | Yes | Created Time |
| updated_at | TIMESTAMP | Yes | Updated Time |

---

# Relationships

profiles

↓

users (1 : 1)

---

# Notes

- One profile only for each user.
- Profile image is stored as a file path.
- Supports multilingual users.
- Ready for future international expansion.