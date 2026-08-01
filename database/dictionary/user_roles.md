# Data Dictionary

Module : Database
Version : DB-1.0
Table : user_roles
Status : Approved

---

# Description

يمثل هذا الجدول العلاقة بين المستخدمين والأدوار.

يسمح للمستخدم الواحد بامتلاك أكثر من دور، ويسمح للدور بأن يكون مرتبطًا بعدة مستخدمين.

---

## Primary Key

id (UUID v7)

---

## Public Identifier

public_id

Example:

URL-000001

---

# Columns

| Column | Type | Required | Description |
|---------|------|----------|-------------|
| id | UUID | Yes | Primary Key |
| public_id | VARCHAR(20) | Yes | Public Identifier |
| user_id | UUID | Yes | User Reference |
| role_id | UUID | Yes | Role Reference |
| assigned_by | UUID | No | Assigned By |
| assigned_at | TIMESTAMP | Yes | Assignment Time |
| expires_at | TIMESTAMP | No | Expiration Date |
| status | SMALLINT | Yes | Status |
| created_at | TIMESTAMP | Yes | Created Time |
| updated_at | TIMESTAMP | Yes | Updated Time |

---

# Relationships

user_roles

↓

users (N : 1)

↓

roles (N : 1)

---

# Business Rules

- لا يجوز تكرار نفس الدور للمستخدم نفسه.
- يمكن للمستخدم امتلاك أكثر من دور.
- يمكن إنهاء صلاحية الدور بتاريخ انتهاء.
- جميع التغييرات تسجل في Audit Logs.

---

# Notes

- يستخدم هذا الجدول نظام RBAC.
- يجب إنشاء فهرس (Unique Index) على:

(user_id, role_id)