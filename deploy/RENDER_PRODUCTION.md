# Render Production Handoff — Al-Saad Backend

هذه الوثيقة مخصصة لنشر Backend السعد على Render بعد تجهيز PostgreSQL الإنتاجي. لا تحتوي ولا يجب أن تحتوي أي كلمة مرور أو connection string حقيقي.

## الحالة الجاهزة

- قاعدة PostgreSQL Production مستقلة موجودة في Supabase.
- مستخدم PostgreSQL مخصص للتطبيق والمهاجرات باسم `al_saad_app` موجود بصلاحيات محدودة.
- كلمة مرور المستخدم مولدة داخل PostgreSQL ومحفوظة في Supabase Vault باسم `al_saad_database_password`، وليست في GitHub.
- ملف `render-production.yaml` يعرّف خدمة API فقط، ولا ينشئ قاعدة بيانات Render ثانية.

## قبل تطبيق الـBlueprint

1. من Supabase افتح **Connect** للمشروع الإنتاجي وانسخ connection string المناسب للاتصال من Render. لا تخمّن عنوان pooler أو المنفذ.
2. استخدم دور `al_saad_app` وكلمة المرور المحفوظة في Vault عند بناء `DATABASE_URL`.
3. يجب أن يكون الاتصال مشفرًا وأن يعمل من منطقة Render Frankfurt.
4. جهّز Web origin الإنتاجي الذي سيُستخدم في `CORS_ORIGINS`.
5. لا تنسخ أي قيمة سرية إلى GitHub أو ملف YAML.

## تطبيق Render Blueprint

استخدم الملف:

`render-production.yaml`

الـBlueprint يجهز:

- خدمة `al-saad-api-production` في Frankfurt.
- أصغر compute مدفوع محدد في الملف لأن **persistent disk** مطلوب لملفات وصور السعد.
- Build للـBackend وPrisma client.
- `preDeployCommand` يشغّل `prisma migrate deploy` ثم seed قبل تشغيل النسخة الجديدة.
- Health check على `/api/v1/health/ready`.
- قرص دائم عند `/var/data/al-saad-media`.
- توليد أسرار JWT و2FA وnotification worker داخل Render.
- `DATABASE_URL` و`CORS_ORIGINS` بقيمة `sync: false` حتى يطلبهما Render ولا يحفظهما في المستودع.

## أول نشر

قبل الضغط النهائي لإنشاء الخدمة تأكد أن:

- `DATABASE_URL` يشير إلى قاعدة Supabase الإنتاجية فقط.
- `CORS_ORIGINS` يساوي Web origin الإنتاجي عبر HTTPS.
- `DEPLOYMENT_ENV=production` و`DELIVERY_TEST_MODE=false`.
- القرص الدائم مرفق على نفس mount path الموجود في `LOCAL_STORAGE_PATH`.

في أول deploy يجب أن ينجح `prisma migrate deploy` على سلسلة migrations الموجودة في `database/prisma/migrations`. القاعدة تُترك فارغة قبل ذلك عمدًا حتى ينشئ Prisma سجل `_prisma_migrations` بنفسه ولا يحدث migration drift.

## التحقق بعد النشر

يجب أن ينجح:

- `GET /api/v1/health/live`
- `GET /api/v1/health/ready` ويعرض database = ok

بعد ربط Web production وTLS نفّذ workflow اليدوي **Production Live Smoke**.

## Go / No-Go

أي فشل في migration أو health readiness أو القرص الدائم أو HTTPS أو CORS يعني **No-Go**. لا يتم تغيير رقم الإصدار إلى 1.0 ولا فتح الخدمة للعامة قبل نجاح هذه الحدود.
