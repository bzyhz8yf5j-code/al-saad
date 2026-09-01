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
- [x] الحساب والتسجيل والدخول باسم المستخدم أو البريد أو **رقم الهاتف**؛ رقم الهاتف موحد E.164 وواجهة الدولة تعرض العلم + الاسم + المفتاح، والعراق `🇮🇶 +964` افتراضي.
- [x] القرآن العثماني الموثق: 114 سورة، 6236 آية، 604 صفحات، وضع مصحف كامل + وضع الآيات مع حفظ الموضع.
- [x] محراب السعد ومواقيت الصلاة والتنبيهات المحلية على iPhone.
- [x] قبلة السعد على Web وiPhone من إحداثيات الجهاز من دون API مدفوع.
- [x] مجالس السعد، صندوق الدعاء، نور باقٍ، سعد الأسرة، مجتمع السعد وحالات الأعضاء.
- [x] قريب منك / أثر المكان بخريطة المساجد والتأكيد المجتمعي وحدود خصوصية الموقع.
- [x] بذرة السعد على Backend/Web/iPhone مع مراجعة وصلاحيات وتدقيق.
- [x] رحلة الأثر: بطاقة السعد، شجرة السعد، الإنجازات وتقرير الأثر الخاص على Web وiPhone.
- [x] وقفة السعد، رحمات السعد، دار السعد ومكتبة السعد أصبحت مساحات Web فعلية وليست شاشات هيكل.
- [x] لوحة إشراف عربية محمية بصلاحيات الخادم وسجل العمليات.
- [x] تكافؤ Native iPhone للوظائف الأساسية واختبارات XcodeGen/Simulator/XCTest.

### بوابات الجودة
- [x] `Web Application Check`.
- [x] `Prisma and Backend Check`.
- [x] `DB-1.0 Baseline and Recovery` مع seed idempotency وCI backup/restore.
- [x] `Post-Merge Staging Smoke`.
- [x] `Production Configuration Check`.
- [x] `iOS Application Check`.
- [x] `Release 1.0 Readiness`.
- [x] Backend/Web Production fail-closed contracts.
- [x] Production Live Smoke يدوي وقراءة فقط.
- [x] iOS Release signing/archive gates من دون تخزين Apple credentials في Git.

### Production والحماية — متحقق فعلياً
- [x] Render Backend وWeb يعملان عبر HTTPS.
- [x] Backend مربوط بقاعدة `al-saad-production` في Supabase و`health/ready` يعيد database healthy.
- [x] `Production Live Smoke` نجح على العناوين الإنتاجية الحقيقية، بما فيها Web security headers.
- [x] persistent storage اختُبر بعد إعادة نشر ثانية وبقي محفوظاً.
- [x] `main` محمي عبر Ruleset فعال باسم `Protect main`؛ PR مطلوب، والحذف وforce-push ممنوعان، ولا يوجد bypass روتيني.
- [x] required release context الثابت هو `Verify release contract and required gates` لتجنب تعليق PRات بسبب path-filtered workflows.

### المتبقي قبل الإعلان الرسمي
- [ ] تسجيل **Production backup/restore drill تشغيلي حقيقي** في قاعدة معزولة؛ اختبار CI لا يحل محله.
- [ ] تثبيت نطاق الإطلاق: Web فقط أو Web + iPhone.
- [ ] Apple signing + TestFlight/App Store إذا كان iPhone ضمن يوم الإطلاق نفسه.
- [ ] تثبيت قرار Remote APNs: داخل 1.0 أو مؤجل؛ تنبيهات الصلاة المحلية لا تعتمد عليه.
- [ ] تثبيت قرار SMS OTP: إذا سيُعلن كقناة تحقق في 1.0 فيلزم مزود رسائل Production واختبار فعلي؛ تسجيل/دخول الهاتف بكلمة المرور لا يتوقف عليه.
- [ ] مراجعة Production نهائية، ثم تسجيل قرار الإصدار ورفع الأرقام وإنشاء `v1.0.0` فقط من commit أخضر ومحمي.

المرجع التنفيذي: `release/1.0-readiness.md`.
قائمة الإغلاق: `release/1.0-final-checklist.md`.
قرار الإطلاق: `release/1.0-launch-decision.md`.
