# Al-Saad Backend v0.4

هذه الحزمة مبنية فوق v0.3 وتضيف:

- لوحة إدارة وإحصاءات أساسية.
- عرض المستخدمين مع البحث والترقيم.
- تفعيل وتعليق وحذف المستخدمين منطقيًا.
- سجل تدقيق للعمليات الإدارية.
- توحيد شكل استجابات API.
- معالج أخطاء عام.
- صلاحيات جديدة: `admin.dashboard.read` و `audit.read`.

## المسارات الجديدة

- `GET /api/v1/admin/dashboard`
- `GET /api/v1/admin/users`
- `PATCH /api/v1/admin/users/:userId/status`
- `GET /api/v1/admin/audit-logs`

شغّل seed بعد تطبيق قاعدة البيانات لمنح مدير المنصة الصلاحيات الجديدة.
