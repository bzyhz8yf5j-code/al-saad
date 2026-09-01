# Al-Saad — Supabase Backup / Restore Runbook

هذه الوثيقة تشغيلية ولا تحتوي أسراراً. وجودها لا يعني أن backup/restore اكتمل؛ يغلق الحاجز فقط بعد وجود نسخة احتياطية فعلية وتجربة استرجاع إلى قاعدة منفصلة.

## الحالة الحالية وخطة 1.0

تم التحقق في 2026-09-01 أن منظمة Supabase الحالية على **Free Plan**. لذلك لا نعتمد على وجود downloadable daily backup من لوحة Supabase لإغلاق حاجز 1.0.

مسار السعد الحالي هو backup منطقي مشفر ومختبر عبر workflow يدوي مستقل:

- `.github/workflows/production-backup-restore.yml`.
- `database/scripts/production_backup_restore_drill.sh`.
- النسخة الخام لا تُرفع كـartifact؛ تُحذف من runner بعد التشفير.
- النسخة التي يمكن الاحتفاظ بها في GitHub Actions تكون مشفرة فقط، وretention الحالي 30 يوماً.
- الاسترجاع التجريبي يتم داخل PostgreSQL 17 معزول في نفس runner، وليس فوق `al-saad-production`.

لا تشغّل هذا workflow قبل ضبط السرّين المطلوبين في GitHub Actions.

## إعداد الأسرار من دون مشاركتها في المحادثة أو Git

في GitHub للمستودع:

`Settings → Secrets and variables → Actions → New repository secret`

أضف:

1. `AL_SAAD_PRODUCTION_DATABASE_URL`
   - استخدم PostgreSQL **Session pooler** connection string من زر `Connect` في مشروع `al-saad-production`.
   - يجب أن يكون اتصالاً حقيقياً بProduction وبصلاحية تسمح بقراءة/dump مخطط `public`.
   - لا تلصق القيمة في issue أو PR أو المحادثة.
2. `AL_SAAD_BACKUP_ENCRYPTION_PASSPHRASE`
   - عبارة مستقلة طويلة لا تقل عن 24 حرفاً.
   - لا تعيد استخدام JWT/CSRF/Database password.
   - احتفظ بها في مدير كلمات المرور؛ بدونها لا يمكن فك artifact المشفر لاحقاً.

بعد ضبط السرّين ودمج workflow في `main`:

`Actions → Production Backup and Restore Drill → Run workflow → Run workflow`

لا تستخدم `Re-run` عند الفشل قبل قراءة السجل وتحديد السبب.

## ماذا يفعل الـworkflow؟

1. يتحقق من أن connection string PostgreSQL حقيقي وغير loopback/example.
2. يفحص مرجع Production الثابت: migrations والجداول و114 سورة و6236 آية.
3. ينشئ `pg_dump` متسقاً لمخطط `public` باستخدام PostgreSQL 17.
4. يسترجع dump إلى PostgreSQL 17 معزول داخل GitHub runner.
5. يشغّل `deploy/verify-restored-database.sql` على قاعدة الاسترجاع فقط.
6. يقارن المراجع الثابتة بين Production والنسخة المسترجعة.
7. يشفر dump بـAES-256-CBC + PBKDF2-SHA256 و250000 iteration.
8. يرفع artifact المشفر وتقريراً غير حساس لمدة 30 يوماً.
9. يحذف dump الخام من runner عند انتهاء السكربت حتى في حالة الفشل.

هذا workflow لا ينفذ `INSERT/UPDATE/DELETE` أو migration على Production.

## الهدف

قبل إعلان 1.0 يجب إثبات أمرين مستقلين:

1. وجود backup فعلي مع retention معروف ومسار واضح لتكراره.
2. نجاح restore drill إلى قاعدة/فرع منفصل من دون لمس Production.

بعد نجاح أول drill يمكن اعتماد تشغيل دوري لاحق في PR منفصل إذا تقرر ذلك، مع مراعاة سقف GitHub Actions وعدم تشغيل نسخ احتياطية أكثر مما نحتاج.

## لقطة ما قبل الاسترجاع

قبل أي drill نسجل من Production أرقاماً غير حساسة للمقارنة:

- عدد migrations المكتملة غير rolled-back.
- عدد جداول `public`.
- عدد سور وآيات القرآن.
- ويمكن تسجيل عدادات إجمالية للحسابات والملفات من دون أسماء أو بريد أو محتوى خاص.

لا تنسخ كلمات مرور أو connection strings إلى GitHub أو هذه الوثيقة.

## إنشاء بيئة الاسترجاع

استخدم إحدى الطرق الآمنة التالية فقط:

- workflow السعد أعلاه، ويسترجع إلى PostgreSQL 17 معزول داخل runner.
- Restore رسمي يوفره Supabase إلى مشروع/قاعدة منفصلة إذا أصبحت الخطة تدعم ذلك لاحقاً.
- Development branch منفصل لا يُستخدم كدليل restore لبيانات Production؛ Supabase branches لا تبدأ ببيانات Production افتراضياً.

ممنوع تنفيذ restore فوق مشروع `al-saad-production` أثناء الاختبار.

## التحقق بعد الاسترجاع

مرجع التحقق هو:

```bash
psql "$RESTORED_DATABASE_URL" -v ON_ERROR_STOP=1 -f deploy/verify-restored-database.sql
```

ويتحقق من:

- تنفيذ queries بلا خطأ.
- وجود migration history.
- جداول الحسابات والقرآن والصلاة والمجالس والملفات.
- 114 سورة و6236 آية.
- sanity counts الأساسية.

## اختبار التطبيق على البيئة المسترجعة

إذا كان مسموحاً ربط Backend تجريبي بقاعدة الاسترجاع:

1. استخدم أسراراً تجريبية منفصلة تماماً عن Production.
2. شغّل `prisma migrate status` أولاً؛ لا تشغّل migration جديداً قبل فهم الحالة.
3. شغّل Backend smoke read-only أو بحساب اختبار مخصص.
4. تحقق من `health/ready` وأن database=`ok`.
5. لا ترسل بريد/SMS/Push حقيقي من بيئة الاسترجاع.

الـworkflow الحالي لا يحتاج ربط Backend؛ التحقق المباشر للschema/data reference يكفي للـdrill الأول.

## نجاح الـdrill

يُعتبر restore drill ناجحاً فقط إذا:

- اكتمل `pg_dump` من Production.
- تم الاسترجاع إلى بيئة منفصلة.
- نجح `deploy/verify-restored-database.sql`.
- طابقت المراجع الثابتة.
- تم إنتاج artifact مشفر وتقرير non-sensitive.
- لم تُنفذ أي mutation على Production.

بعدها فقط نحدّث `release/1.0-readiness.md` و`release/1.0-launch-decision.md` من «backup/restore مفتوح» إلى «مكتمل» مع تاريخ التنفيذ ورقم workflow run فقط، من دون أي secret أو backup content.
