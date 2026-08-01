# Data Dictionary

Module : Database
Version : DB-1.0
Table : notifications
Status : Approved

---

# Description

يمثل هذا الجدول جميع الإشعارات التي ترسل إلى مستخدمي منصة السعد.

يشمل الإشعارات النظامية، والتنبيهات، والإعلانات، والإشعارات الخاصة بالقرآن الكريم، والمجموعات، والمحادثات.

---

## Primary Key

id (UUID v7)

---

## Public Identifier

public_id

Example:

NOT-000001

---

# Columns

| Column | Type | Required | Description |
|---------|------|----------|-------------|
| id | UUID | Yes | Primary Key |
| public_id | VARCHAR(20) | Yes | Public Identifier |
| user_id | UUID | Yes | User Reference |
| type | VARCHAR(50) | Yes | Notification Type |
| title | VARCHAR(255) | Yes | Notification Title |
| body | TEXT | Yes | Notification Content |
| icon | VARCHAR(255) | No | Notification Icon |
| action_url | TEXT | No | Destination Link |
| is_read | BOOLEAN | Yes | Read Status |
| read_at | TIMESTAMP | No | Read Time |
| priority | SMALLINT | Yes | Priority |
| created_at | TIMESTAMP | Yes | Created Time |
| updated_at | TIMESTAMP | Yes | Updated Time |

---

# Relationships

notifications

↓

users (N : 1)

---

# Business Rules

- كل إشعار مرتبط بمستخدم واحد.
- يمكن تمييز الإشعار كمقروء أو غير مقروء.
- لا يحذف الإشعار مباشرة، بل يخضع لسياسة الأرشفة.
- يمكن مستقبلاً دعم الإشعارات الجماعية.

---

# Notification Types

- System
- Quran
- Groups
- Messages
- Reminder
- Announcement
- Security

---

# Notes

- يجب إنشاء Index على:

user_id

is_read

created_at

priority