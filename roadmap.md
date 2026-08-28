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
- [x] تكافؤ Native لميزتي سعد الأسرة ونور باقٍ مدمج في `main`.
- [x] XcodeGen وiPhone Simulator وXCTest للتكافؤ Native ناجحة.
- [x] GitHub Actions runners عادت للتنفيذ الفعلي بعد حل حد الاستخدام.

### بوابات الجودة
- [x] `Web Application Check`.
- [x] `Prisma and Backend Check`.
- [x] `DB-1.0 Baseline and Recovery` مع seed idempotency وbackup/restore.
- [x] `Post-Merge Staging Smoke`.
- [x] `Production Configuration Check`.
- [x] `iOS Application Check`.
- [x] `Release 1.0 Readiness`.
- [x] عقد Production fail-closed للBackend والWeb.
- [x] بوابة تشغيلية تمنع فقدان حماية Production live smoke وإعداد أرشفة iPhone.

### قبل الإعلان الرسمي
- [x] حسم اتجاه التكافؤ Native وتنفيذ سعد الأسرة ونور باقٍ.
- [x] تجهيز Production live smoke آمن ويدوي للـHTTPS والـhealth/database والـWeb security headers.
- [x] تجهيز iOS Release API/signing gate وسكربت archive بدون تخزين أسرار أو Team ID في Git.
- [ ] تجهيز **API إنتاجي HTTPS** وWeb فعليين على DNS وTLS مع PostgreSQL وتخزين دائم وأسرار خارج المستودع.
- [ ] تشغيل `Production Live Smoke` بنجاح على العناوين الإنتاجية الحقيقية.
- [ ] تفعيل حماية `main` / ruleset وفق Issue #31 والفحوص المطلوبة للإصدار.
- [ ] Apple signing وTestFlight/App Store إذا كان تطبيق iPhone ضمن إطلاق 1.0 في نفس اليوم.
- [ ] تسجيل قرار الإصدار وتغيير أرقام النسخ بعد نجاح جميع الشروط، وليس قبلها.

المرجع التنفيذي: `release/1.0-readiness.md`.
