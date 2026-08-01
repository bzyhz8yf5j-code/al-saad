# Data Dictionary

Module : Database
Version : DB-1.0
Table : permissions
Status : Approved

---

# Description

يمثل هذا الجدول جميع الصلاحيات (Permissions) داخل منصة السعد.

كل صلاحية تمنح قدرة محددة داخل النظام، ويتم ربطها بالأدوار عبر جدول role_permissions.

---

## Primary Key

id (UUID v7)

---

## Public Identifier

public_id

Example:

PER-000001

---

# Columns

| Column | Type | Required | Description |
|---------|------|----------|-------------|
| id | UUID | Yes | Primary Key |
| public_id | VARCHAR(20) | Yes | Public Identifier |
| module | VARCHAR(100) | Yes | Module Name |
| code | VARCHAR(150) | Yes | Permission Code |
| name | VARCHAR(150) | Yes | Permission Name |
| description | TEXT | No | Description |
| is_system | BOOLEAN | Yes | System Permission |
| status | SMALLINT | Yes | Status |
| created_at | TIMESTAMP | Yes | Created Time |
| updated_at | TIMESTAMP | Yes | Updated Time |

---

# Examples

- users.view
- users.create
- users.update
- users.delete

- quran.view
- quran.listen
- quran.manage

- groups.view
- groups.create

- reports.view

- settings.manage

---

# Relationships

permissions

↓

role_permissions (N : N)

---

# Notes

- جميع الصلاحيات تستخدم رمزًا (Code) فريدًا.
- يمنع حذف الصلاحيات الأساسية.
- يمكن إضافة صلاحيات جديدة مستقبلاً دون تعديل النظام.