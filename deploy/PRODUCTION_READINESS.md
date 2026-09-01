# Al-Saad Production Readiness

هذه الوثيقة عقد تشغيل للإصدار 1.0 وليست مكاناً للأسرار أو النسخ الاحتياطية أو Apple credentials.

## الحالة الإنتاجية المتحققة

- Backend الإنتاجي يعمل على Render عبر HTTPS.
- Web الإنتاجي يعمل على Render عبر HTTPS.
- Backend مربوط بقاعدة Supabase Production `al-saad-production` باستخدام role تطبيق محدود.
- `GET /api/v1/health/ready` تحقق خارج الاستضافة وأعاد `status=ok` و`database=ok`.
- `Production Live Smoke` الرسمي نجح على HTTPS وAPI readiness/database وWeb HTML وsecurity headers.
- persistent storage اختُبر بعد إعادة نشر مستقلة وبقي marker نفسه.
- `main` محمي عبر Ruleset `Protect main` الفعال؛ راجع `deploy/MAIN_BRANCH_PROTECTION.md`.

هذه النقاط مغلقة ما لم يتغير إعداد Production نفسه.

## ما يفرضه الكود قبل Production

عند ضبط `DEPLOYMENT_ENV=production` في Backend:

- `NODE_ENV=production` وPostgreSQL حقيقي وغير loopback.
- `CORS_ORIGINS` origins عامة HTTPS بلا paths.
- `DELIVERY_TEST_MODE=false`.
- أسرار JWT/2FA/worker مستقلة ولا تمر placeholder values.
- `LOCAL_STORAGE_PATH` مسار مطلق على قرص دائم، وليس `/tmp`.

عند ضبط `AL_SAAD_DEPLOYMENT_ENV=production` في Web:

- `AL_SAAD_API_URL` HTTPS عام عند `/api/v1`.
- `NEXT_PUBLIC_SITE_URL` origin HTTPS عام بلا path.
- `AL_SAAD_CSRF_SECRET` قوي وغير placeholder.

## قاعدة البيانات والنسخ الاحتياطي — الحاجز التشغيلي المفتوح

جهزنا الآن مساراً محلياً محمياً للـProduction backup/restore drill:

- `deploy/production-backup-restore-drill.sh`.
- `deploy/validate-recovery-target.mjs` يمنع restore إلى نفس source ويطلب تأكيداً صريحاً.
- `deploy/collect-production-baseline.sql` يجمع aggregate counts فقط.
- `deploy/verify-restored-database.sql` يفرض جداول الإصدار و114 سورة/6236 آية.
- المقارنة والدليل غير السري يولدان محلياً، والـdump مستثنى من Git.

وجود هذه الأدوات **لا يغلق** Production backup/restore drill. يجب تشغيلها فعلياً أو استخدام restore رسمي من Supabase إلى قاعدة منفصلة، ثم تسجيل مرجع retention/provider غير السري.

اختبار `DB-1.0 Baseline and Recovery` داخل CI يثبت قابلية هندسية لكنه لا يثبت أن Production backup حديث قابل للاسترجاع تشغيلياً.

## إثبات التخزين الدائم — منجز

`health/ready` يفحص `LOCAL_STORAGE_PATH` وتم التحقق من بقاء marker بعد restart مستقل. لا يعاد إلا إذا تغير التخزين/الاستضافة.

## فحوص المصدر قبل أي نشر جديد

```bash
npm --prefix backend run test:production-env
npm --prefix web run test:production-env
node scripts/release-readiness-gate.mjs
node scripts/operational-release-gate.mjs
```

## Production Live Smoke + Final Production review

workflow `.github/workflows/production-live-smoke.yml` يبقى **manual-only** وقراءة فقط لتقليل Actions وعدم إرسال أي mutation إلى Production.

المرحلة الأولى تتحقق من:

- HTTPS عام.
- `/api/v1/health/ready` و`status=ok`/`database=ok`.
- Web HTML وHSTS وX-Content-Type-Options وframe/referrer boundaries.
- عدم تسريب `X-Powered-By`.

المرحلة الثانية `deploy/final-production-review.mjs` تتحقق من طبقة الإطلاق العامة:

- canonical `https://alsaad.app`.
- `/about` و`/privacy`.
- noindex لـlogin/register.
- `robots.txt` و`sitemap.xml` وحدود المسارات الخاصة.
- Web App Manifest العربي RTL.
- الشعار المعتمد وsecurity headers.

تشغل هذه المراجعة عند النشر النهائي أو تغيير الدومين/metadata، لا على كل PR.

## GitHub والدمج — منجز

- Ruleset `Protect main` Active ويستهدف `main`.
- PR مطلوب، الحذف وforce-push ممنوعان، ولا يوجد bypass روتيني.
- required context الثابت هو `Verify release contract and required gates`.

## iPhone إذا كان ضمن الإطلاق المتزامن

- Release لا يستخدم localhost أو staging.
- `ios/scripts/release-signing-gate.sh` يجب أن ينجح مع Production API وApple Team ID الحقيقيين خارج Git.
- Archive ينشأ عبر `ios/scripts/archive-release.sh` أو Xcode بعد نجاح signing gate.
- TestFlight/App Store واختبار جهاز حقيقي إجراءان خارجيان قبل إطلاق iPhone العام.
- APNs ليس مطلوباً لتنبيهات الصلاة المحلية؛ إذا دخل Remote Push في 1.0 فيجب اختبار credentials والاستلام الحقيقي.

## SMS / الهاتف

- التسجيل والدخول برقم الهاتف + كلمة المرور يعملان من دون مزود SMS.
- لا يُعلن SMS verification كميزة Production قبل مزود واختبار OTP حقيقي.

## قرار Go / No-Go

Production wiring وHTTPS وLive Smoke والتخزين وmain protection **منجزة**.

يبقى **No-Go للإعلان الرسمي 1.0** إلى أن يكتمل ما ينطبق من:

1. Production backup/restore drill موثق فعلياً باستخدام المسار أعلاه أو restore رسمي معزول.
2. تحديد Web فقط أو Web + iPhone.
3. Apple signing/TestFlight إذا كان iPhone في يوم الإطلاق.
4. قرار APNs وSMS OTP: داخل النطاق أو مؤجلان صراحة.
5. تشغيل Final Production review على النشر المرشح وتسجيل النتيجة.
6. تسجيل قرار الإصدار في `release/1.0-launch-decision.md` ثم تغيير النسخ/tag من commit أخضر ومحمي فقط.
