# Data Dictionary

Module : Database
Version : DB-1.0
Table : devices
Status : Approved

---

# Description

يمثل هذا الجدول جميع الأجهزة التي استخدمها المستخدم للدخول إلى منصة السعد.

يساعد في إدارة الأجهزة الموثوقة، وإرسال الإشعارات، وتعزيز الأمان.

---

## Primary Key

id (UUID v7)

---

## Public Identifier

public_id

Example:

DEV-000001

---

# Columns

| Column | Type | Required | Description |
|---------|------|----------|-------------|
| id | UUID | Yes | Primary Key |
| public_id | VARCHAR(20) | Yes | Public Identifier |
| user_id | UUID | Yes | User Reference |
| device_name | VARCHAR(255) | Yes | Device Name |
| platform | VARCHAR(50) | Yes | Platform (iOS, Android, Web) |
| os_version | VARCHAR(50) | No | Operating System Version |
| app_version | VARCHAR(50) | No | Application Version |
| push_token | TEXT | No | Push Notification Token |
| is_trusted | BOOLEAN | Yes | Trusted Device |
| last_seen_at | TIMESTAMP | Yes | Last Activity |
| created_at | TIMESTAMP | Yes | Created Time |
| updated_at | TIMESTAMP | Yes | Updated Time |

---

# Relationships

devices

↓

users (N : 1)

↓

sessions (1 : N)

---

# Business Rules

- يمكن للمستخدم امتلاك عدة أجهزة.
- يمكن اعتبار الجهاز موثوقًا بعد التحقق.
- حذف الجهاز يؤدي إلى إنهاء جميع جلساته.
- آخر نشاط يحدث عند كل استخدام.

---

# Notes

- يجب إنشاء Index على:

user_id

platform

last_seen_at