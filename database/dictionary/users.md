# Data Dictionary

Module : Database
Version : DB-1.0
Table : users
Status : Approved

---

# Description

يمثل هذا الجدول جميع حسابات المستخدمين في منصة السعد.

---

## Primary Key

id (UUID v7)

---

## Public Identifier

public_id

Example:

USR-000001

---

# Columns

| Column | Type | Required | Description |
|---------|------|----------|-------------|
| id | UUID | Yes | Primary Key |
| public_id | VARCHAR(20) | Yes | Public Identifier |
| email | VARCHAR(255) | Yes | Email Address |
| phone | VARCHAR(30) | No | Mobile Number |
| password_hash | TEXT | Yes | Encrypted Password |
| status | SMALLINT | Yes | Account Status |
| email_verified_at | TIMESTAMP | No | Email Verification Time |
| phone_verified_at | TIMESTAMP | No | Phone Verification Time |
| last_login_at | TIMESTAMP | No | Last Login |
| tenant_id | UUID | No | Future Multi Tenant |
| created_at | TIMESTAMP | Yes | Created Time |
| updated_at | TIMESTAMP | Yes | Updated Time |
| deleted_at | TIMESTAMP | No | Soft Delete |
| created_by | UUID | No | Created By |
| updated_by | UUID | No | Updated By |
| version | INTEGER | Yes | Record Version |

---

# Relationships

users

↓

profiles (1 : 1)

↓

sessions (1 : N)

↓

devices (1 : N)

↓

user_roles (N : N)

↓

notifications (1 : N)

↓

audit_logs (1 : N)

---

# Notes

- UUID Version 7
- Soft Delete Enabled
- Optimized for Indexing
- Public IDs are unique.