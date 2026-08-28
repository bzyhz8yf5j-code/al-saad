# خارطة طريق السعد

## الإصدار 0.1 — الأساس
- [x] شاشة البداية
- [x] قاعة النور
- [x] الصفحة الرئيسية
- [x] القرآن الكريم
- [x] بطاقة السعد

## الإصدار 0.5 — الحزمة الأساسية
- [x] مجالس السعد
- [x] صندوق الدعاء
- [x] نور باقٍ
- [x] سعد الأسرة

## الإصدار 1.0 — بوابة الإطلاق

### جاهزية المنتج
- [x] محراب السعد ومواقيت الصلاة والتنبيهات ضمن متطلبات النسخة الأولى.
- [x] الحزمة الأساسية 0.1 و0.5 مدمجة في `main`.
- [x] لوحة إشراف عربية محمية بصلاحيات الخادم وسجل العمليات.
- [x] مرجع القرآن العثماني مع تحقق سلامة المصدر والمحتوى.
- [x] بوابة Web مستقلة لجاهزية الإصدار تمنع فقدان الميزات الأساسية أو حماية CSRF.
- [x] اختبار Backend للإشراف والصلاحيات ومنع التعطيل الذاتي.
- [x] تنفيذ مرشح Native لميزتي سعد الأسرة ونور باقٍ على iPhone داخل `feat/ios-1-0-parity`.
- [x] إضافة عقود source/security وXCTest decoding للميزات Native الجديدة.

### بوابات الجودة
- [x] PR #27: Web Application Check.
- [x] PR #27: Prisma and Backend Check.
- [x] PR #27: DB-1.0 Baseline and Recovery مع seed idempotency وbackup/restore.
- [x] PR #27: Post-Merge Staging Smoke.
- [x] PR #27: iOS Application Check شمل XcodeGen وiPhone Simulator وXCTest.
- [x] PR #27: Release 1.0 Readiness.
- [ ] عودة GitHub Actions إلى تخصيص runners بدل الفشل قبل `Checkout` على runs الخاصة بـ`main`.
- [ ] اجتياز iOS Application Check على مرشح التكافؤ Native الجديد.
- [ ] اجتياز Release 1.0 Native Parity contract gate على المرشح نفسه.

### قبل الإعلان الرسمي
- [x] حسم اتجاه التكافؤ: نور باقٍ وسعد الأسرة مطلوبتان Native ضمن مرشح iPhone 1.0 وتم تنفيذ المصدر الخاص بهما.
- [ ] إثبات التكافؤ Native ببناء/XCTest فعلي بعد عودة GitHub Actions.
- [ ] API إنتاجي HTTPS وبيئة نشر فعلية وأسرار خارج المستودع.
- [ ] تفعيل حماية `main` / ruleset والفحوص المطلوبة للإصدار.
- [ ] Apple signing وTestFlight/App Store إذا كان تطبيق iPhone ضمن إطلاق 1.0 في نفس اليوم.
- [ ] تسجيل قرار الإصدار وتغيير أرقام النسخ بعد نجاح جميع الشروط، وليس قبلها.

المرجع التنفيذي: `release/1.0-readiness.md`.
