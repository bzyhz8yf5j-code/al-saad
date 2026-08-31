# Render Production Handoff — Al-Saad API + Web

هذه الوثيقة مخصصة لنشر Backend وWeb السعد معًا على Render بعد تجهيز PostgreSQL الإنتاجي. لا تحتوي ولا يجب أن تحتوي أي كلمة مرور أو connection string حقيقي.

## الحالة الجاهزة

- قاعدة PostgreSQL Production مستقلة موجودة في Supabase.
- مستخدم PostgreSQL مخصص للتطبيق والمهاجرات باسم `al_saad_app` موجود بصلاحيات محدودة.
- كلمة مرور المستخدم مولدة داخل PostgreSQL ومحفوظة في Supabase Vault باسم `al_saad_database_password`، وليست في GitHub.
- ملف `render-production.yaml` يعرّف خدمتي API وWeb، ولا ينشئ قاعدة بيانات Render ثانية.
- كلتا الخدمتين تعملان في Frankfurt وعلى Node 22.22.0.
- ربط Web ↔ API وCORS يعتمد على `RENDER_EXTERNAL_HOSTNAME` الذي يولده Render لكل Web Service، لذلك لا نحتاج كتابة عناوين onrender يدويًا في Blueprint.

## قبل تطبيق الـBlueprint

1. من Supabase افتح **Connect** للمشروع الإنتاجي وانسخ connection string المناسب للاتصال من Render. لا تخمّن عنوان pooler أو المنفذ.
2. استخدم دور `al_saad_app` وكلمة المرور المحفوظة في Vault عند بناء `DATABASE_URL`.
3. يجب أن يكون الاتصال مشفرًا وأن يعمل من منطقة Render Frankfurt.
4. لا تنسخ أي قيمة سرية إلى GitHub أو ملف YAML.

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
- `DATABASE_URL` فقط يبقى `sync: false` لأنه سر خارجي قادم من Supabase.
- `AL_SAAD_WEB_HOSTNAME` يُقرأ من `RENDER_EXTERNAL_HOSTNAME` لخدمة Web، ثم يبني Build/Start قيمة `CORS_ORIGINS=https://<web-host>` تلقائيًا.

### `al-saad-web-production`

- Next.js Web service في Frankfurt.
- Build يشغّل Production environment contract ثم type-check ثم `next build`.
- Start يربط Next.js على `0.0.0.0` ومنفذ Render.
- Health check على `/`.
- `AL_SAAD_DEPLOYMENT_ENV=production`.
- `AL_SAAD_API_HOSTNAME` يُقرأ من `RENDER_EXTERNAL_HOSTNAME` لخدمة API، ويُحوّل أثناء Build/Start إلى `AL_SAAD_API_URL=https://<api-host>/api/v1`.
- `AL_SAAD_SITE_HOSTNAME` self-reference إلى `RENDER_EXTERNAL_HOSTNAME` لخدمة Web، ويُحوّل إلى `NEXT_PUBLIC_SITE_URL=https://<web-host>`.
- `AL_SAAD_CSRF_SECRET` يولد داخل Render ولا يُحفظ في Git.

## قيمة أول نشر التي تدخل يدويًا

عند إنشاء الـBlueprint، القيمة الخارجية الأساسية المطلوبة هي:

- `DATABASE_URL`: قاعدة Supabase الإنتاجية فقط وبمستخدم `al_saad_app`.

أما Web origin وAPI URL وCORS فتُشتق تلقائيًا من أسماء النطاقات الخارجية التي يمنحها Render للخدمتين.

تأكد كذلك أن:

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

بعد توفر عناوين Render العامة نفّذ workflow اليدوي **Production Live Smoke** بالعناوين الحقيقية. ربط دومين مخصص يمكن أن يأتي لاحقًا؛ قبل إعلان 1.0 يجب أن تكون العناوين النهائية المقصودة للإطلاق عبر HTTPS ومثبتة في قرار الإصدار.

## Go / No-Go

أي فشل في migration أو health readiness أو القرص الدائم أو HTTPS أو CORS أو CSRF أو Web-to-API wiring يعني **No-Go**. لا يتم تغيير رقم الإصدار إلى 1.0 ولا فتح الخدمة للعامة قبل نجاح هذه الحدود.
