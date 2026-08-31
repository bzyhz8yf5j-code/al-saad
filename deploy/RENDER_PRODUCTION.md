# Render Production Handoff — Al-Saad API + Web

هذه الوثيقة مخصصة لنشر Backend وWeb السعد معًا على Render بعد تجهيز PostgreSQL الإنتاجي. لا تحتوي ولا يجب أن تحتوي أي كلمة مرور أو connection string حقيقي.

## الحالة الجاهزة

- قاعدة PostgreSQL Production مستقلة موجودة في Supabase.
- مستخدم PostgreSQL مخصص للتطبيق والمهاجرات باسم `al_saad_app` موجود بصلاحيات محدودة.
- كلمة مرور المستخدم مولدة داخل PostgreSQL ومحفوظة في Supabase Vault باسم `al_saad_database_password`، وليست في GitHub.
- ملف `render-production.yaml` يعرّف خدمتي API وWeb، ولا ينشئ قاعدة بيانات Render ثانية.
- كلتا الخدمتين تعملان في Frankfurt وعلى Node 22.22.0.

## قبل تطبيق الـBlueprint

1. من Supabase افتح **Connect** للمشروع الإنتاجي وانسخ connection string المناسب للاتصال من Render. لا تخمّن عنوان pooler أو المنفذ.
2. استخدم دور `al_saad_app` وكلمة المرور المحفوظة في Vault عند بناء `DATABASE_URL`.
3. يجب أن يكون الاتصال مشفرًا وأن يعمل من منطقة Render Frankfurt.
4. حدد Web origin الإنتاجي النهائي عبر HTTPS؛ سيُستخدم نفسه في `CORS_ORIGINS` و`NEXT_PUBLIC_SITE_URL`.
5. حدد عنوان API الإنتاجي النهائي عبر HTTPS ومنتهيًا بـ`/api/v1`؛ سيُستخدم في `AL_SAAD_API_URL`.
6. لا تنسخ أي قيمة سرية إلى GitHub أو ملف YAML.

## تطبيق Render Blueprint

استخدم الملف:

`render-production.yaml`

الـBlueprint يجهز خدمتين:

### `al-saad-api-production`

- Web service في Frankfurt.
- Build للBackend وPrisma client مع اختبار عقد Production قبل البناء.
- `preDeployCommand` يشغّل `prisma migrate deploy` ثم seed قبل تشغيل النسخة الجديدة.
- Health check على `/api/v1/health/ready`.
- persistent disk عند `/var/data/al-saad-media` للصور والملفات.
- توليد أسرار JWT و2FA وnotification worker داخل Render.
- `DATABASE_URL` و`CORS_ORIGINS` بقيمة `sync: false` حتى يطلبهما Render ولا يحفظهما في المستودع.

### `al-saad-web-production`

- Next.js Web service في Frankfurt.
- Build يشغّل Production environment contract ثم type-check ثم `next build`.
- Start يربط Next.js على `0.0.0.0` ومنفذ Render.
- Health check على `/`.
- `AL_SAAD_DEPLOYMENT_ENV=production`.
- `AL_SAAD_API_URL` و`NEXT_PUBLIC_SITE_URL` بقيمة `sync: false`.
- `AL_SAAD_CSRF_SECRET` يولد داخل Render ولا يُحفظ في Git.

## قيم أول نشر

قبل إنشاء الخدمتين تأكد من:

- `DATABASE_URL`: قاعدة Supabase الإنتاجية فقط وبمستخدم `al_saad_app`.
- `CORS_ORIGINS`: Web origin الإنتاجي فقط عبر HTTPS.
- `AL_SAAD_API_URL`: عنوان API الإنتاجي العام عبر HTTPS ومنتهيًا بـ`/api/v1`.
- `NEXT_PUBLIC_SITE_URL`: Web origin الإنتاجي العام عبر HTTPS وبدون path.
- `DEPLOYMENT_ENV=production` و`DELIVERY_TEST_MODE=false` في API.
- `AL_SAAD_DEPLOYMENT_ENV=production` في Web.
- القرص الدائم مرفق على نفس mount path الموجود في `LOCAL_STORAGE_PATH`.

في أول deploy يجب أن ينجح `prisma migrate deploy` على سلسلة migrations الموجودة في `database/prisma/migrations`. القاعدة تُترك فارغة قبل ذلك عمدًا حتى ينشئ Prisma سجل `_prisma_migrations` بنفسه ولا يحدث migration drift.

## التحقق بعد النشر

يجب أن ينجح:

- `GET /api/v1/health/live`.
- `GET /api/v1/health/ready` ويعرض database = ok.
- فتح Web origin وإرجاع HTML مع security headers المعتمدة.
- نجاح Web في الوصول إلى API الحقيقي دون CORS أو CSRF errors.

بعد ربط DNS/TLS النهائيين نفّذ workflow اليدوي **Production Live Smoke** بالعناوين الحقيقية.

## Go / No-Go

أي فشل في migration أو health readiness أو القرص الدائم أو HTTPS أو CORS أو CSRF أو Web-to-API wiring يعني **No-Go**. لا يتم تغيير رقم الإصدار إلى 1.0 ولا فتح الخدمة للعامة قبل نجاح هذه الحدود.
