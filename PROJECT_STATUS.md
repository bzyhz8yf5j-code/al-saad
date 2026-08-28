# PROJECT STATUS

## Project
Al-Saad Platform

---

## Current Milestone

**Release 1.0 Native Parity Candidate**

حزمة الإشراف وجاهزية الإصدار دُمجت في `main`. العمل النشط الآن يغلق التكافؤ Native على iPhone لميزتي **سعد الأسرة** و**نور باقٍ** مع إبقاء الإطلاق الرسمي محكومًا ببوابات الاختبار والنشر.

---

## Development Status

| Module | Status |
|---------|--------|
| Database | ✅ DB-1.0 through DB-2.5 active; migrations, seed idempotency, backup and restore passed on PR #27 |
| Quran Reference | ✅ Versioned Uthmani source + metadata with fixed SHA-256 checks, 114 surahs / 6236 ayahs and coordinate integrity |
| Backend API | ✅ v1.13.0 foundation with auth, privacy, prayer, messaging, Majalis, Dua Box, Lasting Light, Saad Family, moderation and RBAC |
| Web | ✅ v0.5.0 feature baseline + Arabic supervision console + release-readiness gate merged to `main` |
| iOS | 🟡 v0.5.0 foundation + Native سعد الأسرة/نور باقٍ parity source implemented on `feat/ios-1-0-parity`; macOS CI re-verification pending runner availability |
| Supervision | ✅ Arabic «لوحة الإشراف» merged with Backend RBAC, account status safety and audit trail |
| Testing | 🟡 PR #27 passed all six gates including iPhone Simulator XCTest; current post-merge Actions jobs are failing before runner/Checkout and must resume normal execution |
| Deployment | ⏳ Production HTTPS/API environment, deployment credentials, branch protection and final operational setup pending |

---

## Completed Product Gates

- شاشة البداية، قاعة النور، الصفحة الرئيسية، القرآن الكريم، بطاقة السعد.
- محراب السعد ومواقيت الصلاة والتنبيهات ومتطلبات العمل مع ضعف الإنترنت.
- مجالس السعد مع فئات الرجال/النساء، الدعوات، التسميع الصوتي والإشراف.
- معالجة إنشاء المجلس للحسابات القديمة ذات `UNSPECIFIED` مع منع تبديل الفئة بعد تثبيتها.
- صندوق الدعاء وسحابة الدعاء والخصوصية والإشراف.
- نور باقٍ على Web/Backend مع صفحات الذكرى، الصورة المحمية وقراءة الفاتحة غير المكررة.
- سعد الأسرة على Web/Backend مع المساحات الخاصة، الدعوات، الورد العائلي، الإنجاز والتذكير.
- الحسابات والخصوصية والحظر والجلسات والأجهزة والمراسلات والإشعارات.
- البلاغات والاعتراضات وقرارات الإشراف الآمنة للمستخدم المتأثر.
- مرجع القرآن العثماني المضمّن مع تحقق المصدر والمحتوى والحدود.
- لوحة الإشراف العربية مع صلاحيات Backend، البحث بالحسابات، التعليق المؤقت، إعادة التفعيل وسجل العمليات.

---

## Native 1.0 Parity Work

الفرع `feat/ios-1-0-parity` يضيف على iPhone:

- `سعد الأسرة`: المساحات، الدعوات قبول/رفض، تفاصيل الأعضاء، البحث الآمن ودعوة عضو، الورد اليومي، تسجيل الإنجاز، وإعداد التنبيه.
- `نور باقٍ`: سحابة الذكر، بطاقات العضو، إضافة ذكرى، صورة اختيارية عبر PhotosPicker/JPEG ≤ 5MB، قراءة الفاتحة، وإخفاء/إعادة نشر بطاقة المالك.
- صور نور باقٍ تُرفع `PROTECTED` وتُقرأ عبر endpoint يثبت أن الذكرى ظاهرة أو أن طالب الصورة هو المالك.
- صلاحيات الدعوات والحظر وملكية التعديل وidempotency تبقى Backend-authoritative؛ الواجهة لا تُعامل كحد أمني.
- عقود decoding جديدة في `ReleaseParityModelsTests.swift` وعقد source/security جديد داخل `ios/scripts/foundation-gate.sh`.
- ميزتا الأسرة ونور باقٍ مدمجتان داخل `مجتمع السعد` للحفاظ على خمسة تبويبات رئيسية واضحة في iPhone.

---

## CI State After PR #27 Merge

- PR #27 مرّ قبل الدمج عبر `Release 1.0 Readiness`, `Web Application Check`, `Prisma and Backend Check`, `Post-Merge Staging Smoke`, `DB-1.0 Baseline and Recovery`, و`iOS Application Check` بنجاح.
- `iOS Application Check` على PR شمل source security gate، XcodeGen، اختيار iPhone Simulator، وبناء/XCTest ناجح.
- بعد merge commit `5f7c20db4ec0ca6f250a70bad813939ce480ca41` بدأت runs الخاصة بـ`main` تفشل قبل `Checkout` ومن دون steps للrunner؛ أُعيد تشغيلها وحدث النمط نفسه.
- لا يُصنّف هذا كفشل تطبيق، لكنه يمنع وصف `main` بأنه post-merge green حتى تعود GitHub Actions إلى تخصيص runners وتنفيذ الخطوات فعليًا.

---

## Release 1.0 Blocking Conditions

لا يُعلن الإصدار 1.0 ولا تُرفع أرقام Web/iOS إلى `1.0.0` قبل إغلاق ما يلي:

1. عودة GitHub Actions إلى التنفيذ الطبيعي ونجاح جميع الفحوص على أحدث commit/مرشح، لا مجرد وجود workflow definitions.
2. نجاح `iOS Application Check` على مرشح التكافؤ Native الجديد، بما فيه XcodeGen وXCTest على Simulator.
3. توفير API إنتاجي عبر HTTPS ومراجعة TLS/reverse proxy.
4. تجهيز قاعدة بيانات الإنتاج والنسخ الاحتياطي والأسرار خارج المستودع.
5. تفعيل حماية `main` أو GitHub ruleset يمنع تجاوز الفحوص المطلوبة للإصدار.
6. إذا كان iPhone ضمن الإطلاق المتزامن: Apple Developer signing وbundle/entitlements وTestFlight/App Store review settings.
7. Remote APNs يبقى مؤجلًا حتى وجود production signing وpush credentials.

---

## Progress and Security Rules

- Every file is version controlled; historical migrations are immutable and database changes are incremental.
- Documentation is updated before implementation is declared complete.
- `main` must be green at the code-execution level before announcing a release.
- Backup archives, credentials, signing keys and production secrets must never be committed to Git.
- Protected API routes validate JWT and active persisted session; authorization remains server-side.
- Web auth tokens remain in server-set HttpOnly cookies; refresh rotation is server-side only.
- State-changing Web routes validate origin and use signed CSRF protection where migrated.
- Contact information and hidden profile fields are not exposed through public member rendering/search.
- Blocking disables new discovery/profile interaction/messaging/invitations server-side; UI hiding is not authorization.
- Message bodies are never copied into security audit logs.
- Moderation evidence, reviewer identity, reporter identity and reversal snapshots remain private from affected-member APIs.
- Group and family invitations inherit server-side blocking/preferences/permission controls.
- Family details are readable only by accepted members; family owner controls invitations, shared wird and reminder settings.
- Memorial photos remain protected and are served only through privacy-aware routes.
- Prayer calculations declare method, library version, coordinates and timezone; Iraq defaults are not presented as a religious ruling.
- The same user/date/prayer/alert-kind combination is never delivered twice.
- Browser pages do not claim guaranteed closed-app alerts.
- iOS access/refresh tokens live only in Keychain; device identity is random and Keychain-backed.
- iOS location permission is requested only after explicit member action; manual city mode remains available.
- Native prayer notifications use stable identifiers and respect the operating-system pending-notification boundary.
- Native notification routing allows only reviewed internal Al-Saad destinations.
- Native memorial photos use authenticated requests and must never be persisted as public URLs by the client.
- iOS v0.5 does not claim real-time socket messaging. Future WebSocket auth must not put tokens in query URLs and must handle revocation, bounded reconnect/resume and deduplication.
- APNs, TestFlight and production builds require reviewed Apple signing plus production HTTPS API settings.
- A supervision account cannot disable its own access through the quick account-status endpoint.

---

## First-Release Prayer Requirement

**مواقيت ومنبّه الصلاة في محراب السعد** متطلب إلزامي للنسخة الأولى ويشمل تحديد الموقع أو المدينة، الصلاة القادمة، التنبيه الفردي لكل صلاة، خيارات قبل الأذان وعند الوقت، إعداد طريقة الحساب، وضع السعد الخفيف والعمل مع ضعف الإنترنت.

Reference: `docs/requirements/FIRST_RELEASE_PRAYER_TIMES.md`.

---

## Quran Data Boundary

مرجع القرآن الحالي ليس placeholder. `backend/prisma/quran-reference-seed.ts` يقرأ مصادر Uthmani/metadata مضغوطة ومحددة الإصدار، يتحقق من SHA-256 ثابت، ويتحقق من 114 سورة و6236 آية و30 جزءًا و604 صفحات وحدود المرجع قبل اعتماد البيانات المخزنة. أي استبدال للمصدر مستقبلًا يجب أن يمر بنفس عقد التحقق ولا يتم بصمت.

---

## Release Contract

المرجع التنفيذي للإطلاق: `release/1.0-readiness.md`.

---

## Last Updated

2026-08-28
