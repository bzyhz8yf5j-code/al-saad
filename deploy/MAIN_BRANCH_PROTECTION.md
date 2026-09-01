# Al-Saad `main` Branch Protection Policy

هذه الوثيقة تسجل عقد الحماية الفعلي لمرشح الإصدار 1.0، وتفصل بين الحالة التاريخية القديمة والحالة المتحققة الآن.

## الحالة المتحققة الآن

تم إغلاق Issue #31 بعد تفعيل Ruleset فعلي على المستودع والتحقق منه عبر Pull Request اختبار مستقل.

الحماية المعتمدة:

- Ruleset ID: `21962866`.
- الاسم: `Protect main`.
- الحالة: Active.
- الهدف: الفرع الافتراضي `main`.
- لا يوجد bypass روتيني.
- حذف `main` ممنوع.
- Prevent force-push: non-fast-forward / force-push ممنوع.
- Pull Request مطلوب قبل الدمج.
- حل review threads مطلوب قبل الدمج.
- required status context الثابت: `Verify release contract and required gates`.
- integration ID المسجل لهذا السياق: `15368`.
- `Require branches to be up to date before merging` غير مفعل عمداً؛ هذا لا يلغي required check، ويمنع تشغيلات Actions إضافية لا يحتاجها كل PR.

الملاحظة التاريخية `protected: false` التي ظهرت من legacy branch-protection metadata كانت قبل تفعيل Ruleset ولا تمثل الحالة الحالية. GitHub Rulesets يمكن أن تحمي الفرع حتى عندما لا يكون legacy branch-protection endpoint هو مصدر الحماية.

## لماذا required context واحد ثابت؟

بعض workflows المتخصصة تستخدم path filters. جعل كل context متخصص required بصورة عمياء يمكن أن يعلق PR لا يلمس ذلك المسار، لأن GitHub لن ينشئ check أصلاً.

لذلك السياق الثابت المعتمد هو:

- Workflow: `Release 1.0 Readiness`.
- Job: `Verify release contract and required gates`.

هذا السياق يصدر على كل Pull Request، بينما تبقى الفحوص المتخصصة جزءاً من عقد الجودة وتعمل عندما تنطبق مساراتها.

## الفحوص المتخصصة في عقد 1.0

### Web
- Workflow: `Web Application Check`.
- Job: `Lint type-check and build Arabic web app`.

### Backend / Prisma
- Workflow: `Prisma and Backend Check`.
- `Validate Prisma Schema`.
- `Build and smoke-test Backend API`.

### Database
- Workflow: `DB-1.0 Baseline and Recovery`.
- `Apply and smoke-test committed database migrations`.
- `Verify seed idempotency and backup restore`.

### Staging smoke
- Workflow: `Post-Merge Staging Smoke`.
- `Exercise login, token rotation, and moderation flows`.

### Production configuration
- Workflow: `Production Configuration Check`.
- `Verify Backend and Web production environment contracts`.

### iPhone
- Workflow: `iOS Application Check`.
- native security/routing gate.
- native build/XCTest gate.

### Release contract — required
- Workflow: `Release 1.0 Readiness`.
- Job: `Verify release contract and required gates`.

## قواعد الدمج

- لا يدمج PR إذا required release context أحمر أو غير مكتمل.
- لا تستخدم إعادة تشغيل Actions كحل أول؛ اقرأ job/log وحدد السبب ثم أصلح الكود/العقد نفسه.
- لا يستخدم bypass لتجاوز بوابات الإصدار العادية.
- لا يدفع مرشح إصدار مباشرة إلى `main` خارج PR.
- أي تعديل مستقبلي على Ruleset يجب أن يحافظ على منع الحذف وforce-push وعلى required release context.

## التحقق بعد أي تعديل حماية

1. اقرأ Ruleset من GitHub وتأكد أنه Active ويستهدف default branch.
2. افتح PR اختبار صغيراً عند الحاجة، ولا تكرر الاختبار إن لم تتغير سياسة الحماية.
3. تحقق أن required release context يظهر ويمنع الدمج عند فشله.
4. لا تجعل path-filtered context required قبل ضمان أنه يصدر لكل PR.

## قرار الإصدار

الحماية الحالية **تغلق حاجز main protection** للإصدار 1.0. يبقى قرار Go/No-Go النهائي مرتبطاً ببقية الشروط التشغيلية، خصوصاً backup/restore drill وقرارات نطاق iPhone/APNs/SMS وقرار الإصدار نفسه.
