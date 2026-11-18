# السعد — نسخة مشفّرة من الآيفون (بدون Terminal)

**مُجهّز برمجياً فقط؛ لا توجد نسخة إنتاج حقيقية بعد.** الحساب الحالي على Supabase Free لا يوفر نسخاً تلقائية. هذا طريق اختياري لنقل رابط قاعدة الإنتاج مؤقتاً إلى **GitHub Actions Secrets** في مستودع السعد الخاص. تنفيذ هذا الخيار يتطلب قرار المالك؛ لا تضع الروابط أو كلمات المرور بالمحادثة أو الملفات.

## إعداد أسرار GitHub من Safari

افتح https://github.com/bzyhz8yf5j-code/al-saad/settings/secrets/actions/new وأنشئ اثنين واحداً تلو الآخر:

- `AL_SAAD_BACKUP_DB_URL`: من Supabase الخاص بالسعد، Connect → Connection string → Session pooler، منفذ 5432، مشروع `yaphnkknbbilppiwvfju`، وكلمة مرور القاعدة الصحيحة. استعمل `sslmode=require` أو `verify-full`. ممنوع Transaction pooler 6543. لا تنسخ السر إلى الدردشة.
- `AL_SAAD_BACKUP_PASSPHRASE`: عبارة سرية طويلة وعشوائية، **24 حرفاً على الأقل** على سطر واحد، محفوظة بمدير كلمات مرور iPhone بعيداً عن النسخة. ضياع العبارة يعني فقدان إمكانية فك التشفير.

## التشغيل اليدوي

افتح https://github.com/bzyhz8yf5j-code/al-saad/actions/workflows/db-baseline.yml ثم Run workflow واختر الفرع `circleci-project-setup` تحديداً، لا main. عند نجاح Job باسم `Encrypted production public-schema backup (manual, isolated restore)` نزّل Artifact باسم `al-saad-public-encrypted-production-backup` واحفظ ملف `.dump.gpg` في iCloud Drive الخاص أو تخزين مستقل آمن. GitHub يحذف Artifact بعد 7 أيام؛ تأكد من تنزيله.

لا يُنفّذ أي restore على Production. يُستخدم PostgreSQL 17 مؤقت لاستعادة نسخة مخطط public ومقارنة العدادات قبل تشفيرها GPG AES-256. لا تُرفع ملفات plaintext ولا الروابط ولا كلمات المرور.

**الحدود:** هذا يغطي public schema فقط، ولا يشمل ملفات وسائط Render ولا Supabase Storage Objects أو مخططات أخرى. لا تزال جاهزية إصدار 1.0 PENDING حتى نسخ ملفات الوسائط، التأكد من الاحتفاظ الخارجي، وفحص الإصدار الحقيقي. استخدام GitHub Actions يخضع لحصة الدقائق والتخزين في حسابك، ولا نفعّل مدفوعات أو خدمات جديدة تلقائياً. احذف الأسرار بعد الانتهاء إذا لم تعد مطلوبة.
## CircleCI alternative if GitHub Actions billing is blocked

GitHub Actions currently reports failed payment or spending-limit restriction, so do **not** enter production credentials there until the issue is resolved. The existing CircleCI project already has successful runs. A second, optional **manual-only** pipeline parameter `run_backup_checks=true` is available on branch `circleci-project-setup` and uses a **restricted context** `al-saad-backup` with two variables: `AL_SAAD_BACKUP_DB_URL` (session pooler 5432 / TLS, only project yaphnkknbbilppiwvfju) and `AL_SAAD_BACKUP_PASSPHRASE` (24+ random characters, stored separately). Restrict context by project and expression `pipeline.git.branch == "circleci-project-setup"` before adding the secrets.

Start the CircleCI pipeline from the Web UI with config and checkout source branch both `circleci-project-setup`, `run_backup_checks=true`, `run_full_checks=false`. It uses PostgreSQL 17, performs an isolated restoration and AES-256 encryption, and stores **ciphertext only** under artifacts. Download the .gpg file to private iCloud immediately. This is **not** an automatic recurring backup and may consume CircleCI free plan credits. Do not store plaintext or secret values in chats, PRs or logs. Render media/Supabase Storage remain outside the backup scope; release remains PENDING.
