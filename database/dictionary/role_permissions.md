# Data Dictionary

Module : Database
Version : DB-1.0
Table : role_permissions
Status : Approved

---

# Description

يمثل هذا الجدول العلاقة بين الأدوار (Roles) والصلاحيات (Permissions).

يسمح بإسناد عدة صلاحيات للدور الواحد، كما يسمح للصلاحية الواحدة بأن تستخدم في عدة أدوار.

---

## Primary Key

id (UUID v7)

---

## Public Identifier

public_id

Example:

RLP-000001

---

# Columns

| Column | Type | Required | Description |
|---------|------|----------|-------------|
| id | UUID | Yes | Primary Key |
| public_id | VARCHAR(20) | Yes | Public Identifier |
| role_id | UUID | Yes | Role Reference |
| permission_id | UUID | Yes | Permission Reference |
| granted_by | UUID | No | Granted By |
| granted_at | TIMESTAMP | Yes | Granted Time |
| status | SMALLINT | Yes | Status |
| created_at | TIMESTAMP | Yes | Created Time |
| updated_at | TIMESTAMP | Yes | Updated Time |

---

# Relationships

role_permissions

↓

roles (N : 1)

↓

permissions (N : 1)

---

# Business Rules

- يمنع تكرار نفس الصلاحية لنفس الدور.
- جميع التعديلات تسجل في Audit Logs.
- حذف الدور أو الصلاحية يلغي العلاقة تلقائيًا وفق سياسة النظام.

---

# Notes

- يستخدم هذا الجدول مع نظام RBAC.
- يجب إنشاء Unique Index على:

(role_id, permission_id)