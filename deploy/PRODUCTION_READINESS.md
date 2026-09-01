# Al-Saad Production Readiness

هذه الوثيقة عقد تشغيل للإصدار 1.0 وليست مكاناً للأسرار أو النسخ الاحتياطية أو Apple credentials.

## الحالة الإنتاجية المتحققة

الحالة الحالية ليست Blueprint نظرياً فقط:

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

- `NODE_ENV=production`.
- PostgreSQL حقيقي وغير loopback.
- `CORS_ORIGINS` يحتوي origins عامة HTTPS بلا paths.
- `DELIVERY_TEST_MODE=false`.
- `JWT_ACCESS_SECRET` و`JWT_REFRESH_SECRET` مختلفان.
- `TWO_FACTOR_ENCRYPTION_KEY` مستقل.
- `NOTIFICATION_WORKER_SECRET` مستقل.
- `LOCAL_STORAGE_PATH` مسار مطلق على قرص دائم، وليس `storage` نسبياً أو `/tmp`.
- placeholder values الموثقة لا تمر كإعداد إنتاج فعلي.

عند ضبط `AL_SAAD_DEPLOYMENT_ENV=production` في Web:

- `AL_SAAD_API_URL` HTTPS عام عند `/api/v1`.
- `NEXT_PUBLIC_SITE_URL` origin HTTPS عام بلا path.
- `AL_SAAD_CSRF_SECRET` بطول 32 حرفاً على الأقل وليس placeholder موثقاً.

هذه الحدود fail-closed وتتحقق قبل تشغيل الخدمة.

## قاعدة البيانات والنسخ الاحتياطي — الحاجز التشغيلي المفتوح

قبل إعلان 1.0:

- استخدم `prisma migrate deploy` للمigrations الملتزم بها فقط.
- seed الموثق يجب أن يبقى idempotent.
- backup دوري يجب أن يكون خارج Git.
- يجب تنفيذ **restore drill حقيقي** إلى قاعدة منفصلة أو بيئة معزولة قبل الإعلان.
- احتفظ بسياسة retention واضحة ولا تضع backup archive أو credentials في المستودع أو Actions logs.
- اتبع `deploy/SUPABASE_BACKUP_RESTORE.md` و`deploy/verify-restored-database.sql` على قاعدة الاسترجاع فقط.

اختبار `DB-1.0 Baseline and Recovery` داخل CI يثبت قابلية هندسية مهمة، لكنه لا يثبت أن Production backup حديث قابل للاسترجاع تشغيلياً.

## إثبات التخزين الدائم — منجز

`health/ready` يفحص مسار `LOCAL_STORAGE_PATH` ويستخدم marker غير حساس لإثبات الاستمرار. تم تنفيذ إعادة نشر ثانية وتحقق بقاء `storage=ok` والبصمة نفسها؛ لا يعاد هذا الاختبار إلا إذا تغير إعداد القرص/المسار/الاستضافة.

## فحوص المصدر قبل أي نشر جديد

```bash
npm --prefix backend run test:production-env
npm --prefix web run test:production-env
node scripts/release-readiness-gate.mjs
node scripts/operational-release-gate.mjs
```

والبوابات الآلية المقابلة:

- `Release 1.0 Readiness`.
- `Web Application Check` عند تغييرات Web.
- `Prisma and Backend Check` عند تغييرات Backend/Prisma.
- `DB-1.0 Baseline and Recovery` عند تغييرات قاعدة البيانات.
- `Production Configuration Check` عند تغييرات إعداد Production.
- `iOS Application Check` عند تغييرات Native.

## Production Live Smoke

workflow `.github/workflows/production-live-smoke.yml` يبقى **manual-only** وقراءة فقط. شغله عند نشر Production جديد أو عند تغيير إعداد الشبكة/الدومين/الاستضافة، لا عند كل PR.

يتحقق من:

- HTTPS عام.
- `/api/v1/health/ready`.
- `status=ok` و`database=ok`.
- Web HTML.
- HSTS و`X-Content-Type-Options` وحماية frame/referrer.
- عدم تسريب `X-Powered-By`.

## GitHub والدمج — منجز

- GitHub-hosted runners تنفذ العمل الفعلي.
- Ruleset `Protect main` Active ويستهدف `main`.
- PR مطلوب، الحذف وforce-push ممنوعان، ولا يوجد bypass روتيني.
- required context الثابت هو `Verify release contract and required gates`.
- الفحوص ذات path filters لا تُجعل required بشكل أعمى حتى لا تعلق PRات لا تنشئ تلك checks.

التفاصيل المرجعية: `deploy/MAIN_BRANCH_PROTECTION.md`.

## iPhone إذا كان ضمن الإطلاق المتزامن

- Release لا يستخدم localhost أو staging.
- `ios/scripts/release-signing-gate.sh` يجب أن ينجح مع Production API وApple Team ID الحقيقيين خارج Git.
- Archive ينشأ عبر `ios/scripts/archive-release.sh` أو Xcode بعد نجاح signing gate.
- TestFlight/App Store واختبار جهاز حقيقي يبقيان إجراءين خارجيين قبل إطلاق iPhone العام.
- APNs ليس مطلوباً لتنبيهات الصلاة المحلية؛ إذا أدخل Remote Push في 1.0 فيجب اختبار credentials والاستلام الحقيقي.

## SMS / الهاتف

- التسجيل والدخول برقم الهاتف + كلمة المرور يعملان من دون مزود SMS.
- Backend يحتوي مسار OTP للحسابات المتحقق منها، لكن لا يُعلن SMS verification كميزة Production قبل اختيار مزود الرسائل واختبار الإرسال الحقيقي.
- `phoneVerifiedAt` لا يستخدم كادعاء تحقق إلا بعد OTP فعلي.

## قرار Go / No-Go

Production wiring وHTTPS وLive Smoke والتخزين وmain protection **منجزة**.

يبقى **No-Go للإعلان الرسمي 1.0** إلى أن يكتمل ما ينطبق من:

1. Production backup/restore drill موثق.
2. تحديد Web فقط أو Web + iPhone.
3. Apple signing/TestFlight إذا كان iPhone في يوم الإطلاق.
4. قرار APNs وSMS OTP: داخل النطاق أو مؤجلان صراحة.
5. مراجعة Production النهائية.
6. تسجيل قرار الإصدار في `release/1.0-launch-decision.md` ثم تغيير النسخ/tag من commit أخضر ومحمي فقط.
