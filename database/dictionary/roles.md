# Data Dictionary

Module : Database
Version : DB-1.0
Table : roles
Status : Approved

---

# Description

يمثل هذا الجدول جميع الأدوار (Roles) داخل منصة السعد.

يستخدم للتحكم بصلاحيات المستخدمين وفق نظام RBAC (Role Based Access Control).

---

## Primary Key

id (UUID v7)

---

## Public Identifier

public_id

Example:

ROL-000001

---

# Columns

| Column | Type | Required | Description |
|---------|------|----------|-------------|
| id | UUID | Yes | Primary Key |
| public_id | VARCHAR(20) | Yes | Public Identifier |
| name | VARCHAR(100) | Yes | Role Name |
| code | VARCHAR(100) | Yes | Internal Role Code |
| description | TEXT | No | Description |
| is_system | BOOLEAN | Yes | System Role |
| status | SMALLINT | Yes | Status |
| created_at | TIMESTAMP | Yes | Created Time |
| updated_at | TIMESTAMP | Yes | Updated Time |

---

# Default Roles

- أمين المنصة
- مشرف
- معلم
- إمام
- داعية
- عضو
- زائر

---

# Relationships

roles

↓

user_roles (N : N)

↓

role_permissions (N : N)

---

# Notes

- أسماء الأدوار قابلة للترجمة.
- يمنع حذف الأدوار الأساسية للنظام.
- جميع الصلاحيات تُدار عبر جدول role_permissions.