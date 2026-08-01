# Data Dictionary

Module : Database
Version : DB-1.0
Table : sessions
Status : Approved

---

# Description

يمثل هذا الجدول جميع جلسات تسجيل الدخول للمستخدمين داخل منصة السعد.

يساعد في إدارة الأجهزة النشطة، وتسجيل الخروج من جميع الأجهزة، وتعزيز الأمان.

---

## Primary Key

id (UUID v7)

---

## Public Identifier

public_id

Example:

SES-000001

---

# Columns

| Column | Type | Required | Description |
|---------|------|----------|-------------|
| id | UUID | Yes | Primary Key |
| public_id | VARCHAR(20) | Yes | Public Identifier |
| user_id | UUID | Yes | User Reference |
| device_id | UUID | No | Device Reference |
| ip_address | VARCHAR(45) | Yes | IP Address |
| user_agent | TEXT | Yes | Browser / Device Info |
| access_token | TEXT | Yes | Access Token |
| refresh_token | TEXT | Yes | Refresh Token |
| expires_at | TIMESTAMP | Yes | Expiration Time |
| last_activity_at | TIMESTAMP | Yes | Last Activity |
| revoked_at | TIMESTAMP | No | Revoked Time |
| created_at | TIMESTAMP | Yes | Created Time |
| updated_at | TIMESTAMP | Yes | Updated Time |

---

# Relationships

sessions

↓

users (N : 1)

↓

devices (N : 1)

---

# Business Rules

- يسمح للمستخدم بامتلاك عدة جلسات.
- يمكن إنهاء جلسة واحدة أو جميع الجلسات.
- انتهاء صلاحية Access Token لا يلغي Refresh Token إذا كان ما يزال صالحًا.
- جميع عمليات تسجيل الدخول والخروج تسجل في Audit Logs.

---

# Notes

- يستخدم النظام JWT أو أي نظام مصادقة معتمد.
- يجب إنشاء Index على:

user_id

device_id

expires_at