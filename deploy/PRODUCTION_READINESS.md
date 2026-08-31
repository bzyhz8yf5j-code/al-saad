# Al-Saad Production Readiness

هذه الوثيقة عقد تجهيز وليست إعلان نشر. لا توضع فيها كلمات المرور أو المفاتيح الحقيقية.

## ما يفرضه الكود قبل Production

عند ضبط `DEPLOYMENT_ENV=production` في Backend:

- يجب أن يكون `NODE_ENV=production`.
- قاعدة البيانات PostgreSQL حقيقية وغير loopback.
- `CORS_ORIGINS` يحتوي origins عامة عبر HTTPS فقط ومن دون paths.
- `DELIVERY_TEST_MODE=false`.
- `JWT_ACCESS_SECRET` و`JWT_REFRESH_SECRET` مختلفان.
- `TWO_FACTOR_ENCRYPTION_KEY` مطلوب ومستقل عن JWT secrets.
- `NOTIFICATION_WORKER_SECRET` مطلوب ومستقل عن بقية الأسرار.
- `LOCAL_STORAGE_PATH` مسار مطلق على قرص دائم، وليس `storage` نسبيًا أو `/tmp`.
- القيم النموذجية مثل `example.com` و`GENERATE...` و`replace-with...` لا تُقبل كإعداد إنتاج فعلي.

عند ضبط `AL_SAAD_DEPLOYMENT_ENV=production` في Web:

- `AL_SAAD_API_URL` عنوان HTTPS عام ومساره هو `/api/v1`.
- `NEXT_PUBLIC_SITE_URL` origin عام عبر HTTPS ومن دون path.
- `AL_SAAD_CSRF_SECRET` موجود وطوله 32 حرفًا على الأقل ولا يستخدم قيمة نموذجية موثقة.

هذه القواعد تتحقق قبل تشغيل الخدمة بدل السماح بإطلاق إعداد ناقص.

## قبل ربط الدومين الحقيقي

1. اختر origin رسمي للويب وorigin رسمي للـAPI.
2. فعّل DNS وTLS لدى مزود الاستضافة، ولا تضع TLS private keys في GitHub.
3. جهّز PostgreSQL إنتاجي مع مستخدم محدود الصلاحيات واتصال مشفر.
4. جهّز قرصًا دائمًا للصور والملفات واربط `LOCAL_STORAGE_PATH` بمسار mount حقيقي.
5. أنشئ الأسرار الأربعة المستقلة واحفظها في Secret Manager/لوحة مزود الاستضافة فقط.
6. جهّز SMTP/SMS/Push فقط للقنوات المراد تشغيلها فعليًا؛ لا تستخدم `DELIVERY_TEST_MODE` في الإنتاج.
7. اترك `render.yaml` الحالي للـStaging. لا تحوله إلى Production بتبديل أسماء أو domains يدويًا.

## قاعدة البيانات والنسخ الاحتياطي

قبل إعلان 1.0:

- طبّق migrations الملتزم بها فقط باستخدام `prisma migrate deploy`.
- نفّذ seed الموثق بعد migration.
- فعّل backup دوري لدى مزود PostgreSQL.
- نفّذ restore drill إلى قاعدة منفصلة قبل إعلان 1.0.
- احتفظ بسياسة retention واضحة ولا تخزن backup archives داخل المستودع.
- اتبع `deploy/SUPABASE_BACKUP_RESTORE.md` واستخدم `deploy/verify-restored-database.sql` على قاعدة الاسترجاع فقط.

وجود runbook لا يغلق حاجز backup/restore وحده؛ يجب تسجيل تنفيذ حقيقي منفصل عن Production.

## إثبات التخزين الدائم

`GET /api/v1/health/ready` يفحص قاعدة البيانات ومسار `LOCAL_STORAGE_PATH`. في Production ينشئ marker صغيراً غير حساس داخل القرص الدائم ويعيد بصمة مختصرة باسم `storageProbe`.

لإغلاق حاجز persistence:

1. بعد نشر النسخة التي تحتوي probe، سجّل قيمة `storageProbe` الأولى.
2. نفّذ نشر/إعادة تشغيل مستقلة للخدمة.
3. اقرأ `health/ready` مرة ثانية.
4. يجب أن يبقى `storage=ok` وتبقى نفس `storageProbe` بعد restart.

تغيّر البصمة بعد restart يعني أن المسار لم يبقَ محفوظاً ويظل القرار **No-Go** للملفات حتى إصلاح القرص.

## فحوص ما قبل Go-Live

شغّل أو تأكد من نجاح:

```bash
npm --prefix backend run test:production-env
npm --prefix web run test:production-env
node scripts/release-readiness-gate.mjs
```

ثم بعد نشر المرشح على العناوين الفعلية:

```bash
curl --fail https://API_ORIGIN/api/v1/health/live
curl --fail https://API_ORIGIN/api/v1/health/ready
curl --fail https://API_ORIGIN/api/v1/system/info
curl --fail https://WEB_ORIGIN/
```

ويجب بعد ذلك تنفيذ smoke test للحساب وتسجيل الدخول/refresh والخصوصية والإشراف على بيئة إنتاج تجريبية آمنة قبل فتحها للعامة.

## GitHub والدمج

قبل إعلان 1.0:

- يجب أن تعود GitHub Actions إلى تنفيذ runners فعليًا بدل الفشل قبل `Checkout`.
- فعّل حماية `main` أو ruleset يمنع الدمج عند فشل الفحوص المطلوبة.
- اجعل `Production Configuration Check` من الفحوص المطلوبة مع بوابات Web وBackend/Prisma وDatabase وRelease وiOS وفق نطاق الإصدار.
- لا تستخدم bypass لإعلان الإصدار.
- اتبع عقد `deploy/MAIN_BRANCH_PROTECTION.md`، مع الانتباه إلى أن path-filtered workflows لا يجوز جعلها required بطريقة تترك PR عالقًا عندما لا يُنشأ check أصلًا.

تم التحقق في 2026-08-31 من أن metadata الحالية لـ`main` ما زالت تعرض `protected: false`، لذلك الحماية الفعلية ما زالت حاجزًا تشغيليًا وليست منجزة بمجرد وجود هذه الوثائق.

## iPhone إذا كان ضمن الإطلاق المتزامن

- لا تستخدم عنوان localhost أو staging في نسخة App Store/TestFlight.
- ضع HTTPS API الإنتاجي في إعداد البناء المعتمد.
- أكمل Apple Developer signing والـbundle/entitlements ومراجعة TestFlight/App Store.
- لا تعتبر APNs جاهزًا قبل مفاتيح Production والتوقيع واختبار الاستلام الحقيقي.

## قرار Go / No-Go

**Go** فقط عندما تكون الفحوص الفعلية خضراء، TLS والدومينات وقاعدة البيانات والقرص الدائم والأسرار والنسخ الاحتياطي جاهزة، ويُسجل قرار الإصدار صراحة.

أي نقص في عنصر من العناصر أعلاه يعني **No-Go** ولا يغيّر رقم المشروع إلى 1.0 لمجرد وجود الكود.
