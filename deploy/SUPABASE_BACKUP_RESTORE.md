# Al-Saad — Supabase Backup / Restore Runbook

هذه الوثيقة تشغيلية ولا تحتوي أسراراً. وجود الأدوات لا يعني أن backup/restore اكتمل؛ يغلق الحاجز فقط بعد نسخة فعلية من Production وتجربة استرجاع إلى قاعدة منفصلة.

## الهدف

قبل إعلان 1.0 يجب إثبات أمرين مستقلين:

1. وجود backup دوري لدى مزود PostgreSQL مع retention معروف.
2. نجاح restore drill إلى قاعدة/مشروع منفصل من دون لمس Production.

## الأدوات الجاهزة في المستودع

- `deploy/collect-production-baseline.sql`: لقطة aggregate-only بلا أسماء أو بريد أو هواتف أو محتوى خاص.
- `deploy/validate-recovery-target.mjs`: يمنع source/target المتطابقين ويطلب تأكيداً صريحاً قبل restore.
- `deploy/production-backup-restore-drill.sh`: ينفذ pg_dump ثم restore إلى الهدف المعزول والتحقق والمقارنة.
- `deploy/verify-restored-database.sql`: يفشل إذا غابت الجداول الأساسية أو لم يكن مرجع القرآن 114 سورة و6236 آية.
- `deploy/compare-recovery-snapshots.mjs`: يقارن العدادات الإجمالية قبل/بعد الاسترجاع.
- `deploy/render-recovery-evidence.mjs`: يولد دليلاً غير سري يحتوي counts + حجم النسخة + SHA-256 فقط.

كل الملفات الناتجة تحفظ افتراضياً تحت `.tmp/production-recovery-drill/` وهي مستثناة من Git.

## قبل التشغيل

ثبت أدوات PostgreSQL المتوافقة مع نسخة الخادم: `psql`, `pg_dump`, `pg_restore`.

جهز خارج Git:

```bash
export AL_SAAD_PRODUCTION_DATABASE_URL='postgresql://...'
export AL_SAAD_RESTORE_DATABASE_URL='postgresql://...'
export AL_SAAD_CONFIRM_RESTORE_TARGET='RESTORE_TO_ISOLATED_DRILL_DATABASE'
```

إذا كان هدف الاسترجاع PostgreSQL محلياً ومؤقتاً فقط:

```bash
export AL_SAAD_ALLOW_LOCAL_RESTORE_TARGET=true
```

لا تضع القيم الفعلية في Issue أو PR أو Actions log.

## التنفيذ

بعد التحقق يدوياً أن `AL_SAAD_RESTORE_DATABASE_URL` قاعدة disposable منفصلة:

```bash
bash deploy/production-backup-restore-drill.sh
```

البرنامج:

1. يتحقق أن Production source عام وليس localhost/private.
2. يرفض تطابق هوية source/target.
3. يجمع لقطة aggregate-only من Production.
4. ينشئ custom-format `pg_dump` بلا ownership/ACL.
5. يسجل SHA-256 محلياً.
6. ينفذ `pg_restore --clean --if-exists` على **الهدف المؤكد فقط**.
7. يشغل assertions على الجداول ومرجع القرآن.
8. يقارن migrations/tables/Quran/users/profiles/sessions/files aggregate counts.
9. يولد `recovery-evidence.md` بلا connection strings أو هوية أعضاء.

## معيار النجاح

نجاح السكربت يعني أن backup الملف الذي أنشأه السكربت استُرجع إلى الهدف المعزول وتطابقت العدادات المختارة. لكنه لا يغلق قرار 1.0 وحده.

قبل تغيير `PENDING` يجب أيضاً تسجيل، خارج الأسرار:

- مرجع provider backup/retention الفعلي.
- وقت النسخة ووقت الاسترجاع.
- أن الهدف كان معزولاً وتم حذفه/إيقافه بعد الاختبار.
- اسم المراجع وتاريخ المراجعة.

لا ترفع ملف `.dump` إلى GitHub ولا ترسله داخل المحادثات.

## إذا كان Supabase يوفر restore رسمي

يجوز استخدام restore الرسمي إلى مشروع منفصل بدلاً من pg_dump، ثم تشغيل:

```bash
psql "$AL_SAAD_RESTORE_DATABASE_URL" -X -v ON_ERROR_STOP=1 -f deploy/verify-restored-database.sql
```

وفي هذه الحالة خذ snapshot aggregate-only من Production ومن restored project وقارنها بنفس أداة المقارنة.

## حدود الأمان

- ممنوع restore فوق مشروع `al-saad-production` أثناء drill.
- ممنوع تعطيل TLS لقاعدة PostgreSQL بعيدة.
- ممنوع تخزين backup أو database URLs في Git.
- CI recovery لا يعوض restore drill حقيقي من Production.
- لا يتم تحديث `release/1.0-launch-decision.md` إلى APPROVED تلقائياً؛ هذا قرار موثق منفصل.

## المسار الاختياري للأيفون (مشفّر، خاص بالمستودع)

انظر `deploy/IOS_GITHUB_ENCRYPTED_BACKUP.md`. هذا استثناء اختياري من قاعدة عدم إدخال Production URL في CI: يتطلب حفظ الاتصال في GitHub Actions Secret بموافقة المالك، على مستودع خاص، بتشغيل يدوي على فرع المرشح فقط. لا توجد نسخ تلقائية أو نقل لبيانات الإنتاج إلى Logs. يرفع Artifact مشفراً فقط، وباحتفاظ 7 أيام. يظل نسخ الصور/الوسائط خارج هذه العملية، ولا تنقلب حالة الإطلاق إلى APPROVED تلقائياً.
