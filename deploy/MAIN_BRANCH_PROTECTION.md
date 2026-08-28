# Al-Saad `main` Branch Protection Policy

هذه الوثيقة هي عقد الحماية المطلوب للإطلاق 1.0. لا تمثل أن الحماية فُعّلت فعليًا.

## الحالة التي تم التحقق منها

في 2026-08-29 أعاد GitHub metadata للفرع `main` القيمة `protected: false` مع required status checks غير مفعلة، كما كانت قائمة repository rulesets فارغة. لذلك يبقى تفعيل الحماية حاجزًا تشغيليًا قبل إعلان 1.0.

مشكلة Issue #29 الخاصة بتوقف GitHub-hosted runners قبل `Checkout` تم تشخيصها على أنها استنفاد 3,000 دقيقة Actions المشمولة مع budget بقيمة صفر. بعد تعديل ميزانية Actions عادت runners إلى التنفيذ الفعلي ونجحت بوابات PR #28 بما فيها macOS/XCTest.

## السياسة المطلوبة

يجب أن يستهدف Branch Protection أو Ruleset الفرع الافتراضي `main` ويحقق على الأقل:

- منع الدمج عند وجود required checks غير ناجحة أو لم تُنفذ فعليًا.
- `Prevent force-push`: منع force-push إلى `main`.
- منع حذف `main`.
- طلب Pull Request قبل الدمج بدل push مباشر لمرشحات الإصدار.
- تطبيق القواعد على المسؤولين أيضًا أو إبقاء bypass محدودًا ومراجعًا لحالات الطوارئ فقط، وليس للإطلاق العادي.
- عدم السماح باستخدام bypass لتجاوز فحوص Release 1.0.

## الفحوص المطلوبة لمرشح 1.0

يجب ربط الحماية بالفحوص المناسبة للمسارات المتغيرة، مع اعتبار الفحوص التالية جزءًا من عقد الإصدار:

### Web
- Workflow: `Web Application Check`
- Job: `Lint type-check and build Arabic web app`

### Backend / Prisma
- Workflow: `Prisma and Backend Check`
- Jobs:
  - `Validate Prisma Schema`
  - `Build and smoke-test Backend API`

### Database
- Workflow: `DB-1.0 Baseline and Recovery`
- Jobs:
  - `Apply and smoke-test committed database migrations`
  - `Verify seed idempotency and backup restore`

### Staging smoke
- Workflow: `Post-Merge Staging Smoke`
- Job: `Exercise login, token rotation, and moderation flows`

### Production configuration
- Workflow: `Production Configuration Check`
- Job: `Verify Backend and Web production environment contracts`

### iPhone
- Workflow: `iOS Application Check`
- Jobs:
  - `Run native security and routing gate`
  - `Generate build and test native iPhone app`

### Release contract
- Workflow: `Release 1.0 Readiness`
- Job: `Verify release contract and required gates`

## ملاحظة مهمة حول path filters

بعض workflows تعمل فقط عندما تتغير مسارات تخصها. عند إعداد required status checks يجب تجنب تكوين يعلّق Pull Requests إلى الأبد لأن check مطلوب لكنه لم يُنشأ بسبب path filter. الحل المعتمد يجب أن يكون واحدًا من الآتي:

1. Required workflows/ruleset مصمم بحيث ينفذ check خفيف دائمًا ويقرر داخليًا إن كانت المهمة الثقيلة مطلوبة، أو
2. Required checks عامة ثابتة تغطي عقد الإصدار وتستدعي الفحوص المتخصصة حسب التغيير، أو
3. Ruleset/required-workflow configuration تدعم تشغيل workflow المطلوب لكل PR إلى `main`.

لا تُفعّل قائمة contexts بشكل أعمى قبل حل هذه النقطة.

## قبل التفعيل النهائي

- تأكد أن GitHub-hosted runners ما زالت تصل إلى `Checkout` وأن Budget Actions لا يوقفها عند حد الصرف.
- نفّذ كل workflows على PR فعلي وسجل أسماء status contexts التي تظهر في GitHub كما هي.
- فعّل الحماية باستخدام الأسماء الفعلية، ثم افتح PR تجريبيًا للتأكد أن الدمج يُمنع عند فشل check ويُسمح به فقط عند النجاح.
- لا تعتبر مجرد ظهور check باللون الأحمر تحققًا من التطبيق؛ يجب أن تنفذ الخطوات فعليًا.

## قرار الإصدار

`main` غير المحمي أو المحمي بحواجز يمكن تجاوزها للإطلاق العادي = **No-Go** للإصدار 1.0.
