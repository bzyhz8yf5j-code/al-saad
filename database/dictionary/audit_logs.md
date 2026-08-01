# Data Dictionary

Module : Database
Version : DB-1.0
Table : audit_logs
Status : Approved

---

# Description

يمثل هذا الجدول سجل العمليات (Audit Trail) داخل منصة السعد.

يسجل جميع العمليات الحساسة التي تتم داخل النظام بهدف التتبع، والمراجعة، وتحليل المشاكل، وتعزيز الأمان.

---

## Primary Key

id (UUID v7)

---

## Public Identifier

public_id

Example:

AUD-000001

---

# Columns

| Column | Type | Required | Description |
|---------|------|----------|-------------|
| id | UUID | Yes | Primary Key |
| public_id | VARCHAR(20) | Yes | Public Identifier |
| user_id | UUID | No | User Reference |
| module | VARCHAR(100) | Yes | Module Name |
| action | VARCHAR(100) | Yes | Executed Action |
| entity | VARCHAR(100) | Yes | Target Table |
| entity_id | UUID | No | Target Record |
| old_values | JSON | No | Previous Values |
| new_values | JSON | No | New Values |
| ip_address | VARCHAR(45) | No | IP Address |
| user_agent | TEXT | No | Browser / Device |
| created_at | TIMESTAMP | Yes | Event Time |

---

# Relationships

audit_logs

↓

users (N : 1)

---

# Business Rules

- لا يجوز تعديل أو حذف سجلات Audit Logs.
- جميع العمليات الإدارية تسجل تلقائياً.
- جميع عمليات تسجيل الدخول والخروج تسجل.
- جميع تغييرات الصلاحيات والأدوار تسجل.
- يستخدم فقط للمراجعة والتحقيق.

---

# Tracked Actions

- Login
- Logout
- Create
- Update
- Delete
- Restore
- Approve
- Reject
- Assign Role
- Remove Role
- Export
- Import

---

# Notes

- يجب إنشاء Index على:

user_id

module

action

created_at