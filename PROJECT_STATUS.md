# PROJECT STATUS

## Project
Al-Saad Platform

---

## Current Milestone

**Release 1.0 Readiness Candidate**

الحزمة الوظيفية الأساسية حتى 0.5 موجودة في `main`. المرحلة الحالية ليست إضافة اسمية لرقم 1.0، بل إغلاق بوابات الإشراف والجودة والتكافؤ والنشر قبل إعلان الإطلاق الرسمي.

---

## Development Status

| Module | Status |
|---------|--------|
| Database | ✅ DB-1.0 through DB-2.5 active; migrations, seed idempotency, backup and restore green |
| Quran Reference | ✅ Versioned Uthmani source + metadata with fixed SHA-256 checks, 114 surahs / 6236 ayahs and coordinate integrity |
| Backend API | ✅ v1.13.0 foundation green with auth, privacy, prayer, messaging, Majalis, Dua Box, Lasting Light, Saad Family, moderation and RBAC |
| Web | 🟢 v0.5.0 feature baseline; release-readiness and supervision console work active for 1.0 candidate |
| iOS | 🟡 Native v0.5.0 security/moderation/community foundation exists; current 1.0 candidate must re-run native gate and decide Lasting Light/Saad Family parity |
| Supervision | 🟢 Backend RBAC exists; Arabic Web «لوحة الإشراف» active in the 1.0 readiness candidate |
| Testing | 🟢 Independent Web, Backend/Prisma, Database recovery, staging, iOS and release-contract gates |
| Deployment | ⏳ Production HTTPS/API environment, deployment credentials and final operational setup pending |

---

## Completed Product Gates

- شاشة البداية، قاعة النور، الصفحة الرئيسية، القرآن الكريم، بطاقة السعد.
- محراب السعد ومواقيت الصلاة والتنبيهات ومتطلبات العمل مع ضعف الإنترنت.
- مجالس السعد مع فئات الرجال/النساء، الدعوات، التسميع الصوتي والإشراف.
- معالجة إنشاء المجلس للحسابات القديمة ذات `UNSPECIFIED` مع منع تبديل الفئة بعد تثبيتها.
- صندوق الدعاء وسحابة الدعاء والخصوصية والإشراف.
- نور باقٍ مع صفحات الذكرى، الصورة المحمية وقراءة الفاتحة غير المكررة.
- سعد الأسرة مع المساحات الخاصة، الدعوات، الورد العائلي، الإنجاز والتذكير.
- الحسابات والخصوصية والحظر والجلسات والأجهزة والمراسلات والإشعارات.
- البلاغات والاعتراضات وقرارات الإشراف الآمنة للمستخدم المتأثر.
- مرجع القرآن العثماني المضمّن مع تحقق المصدر والمحتوى والحدود.

---

## 1.0 Candidate Work in This Gate

- إضافة واجهة عربية باسم **لوحة الإشراف** بدل واجهة منفصلة باسم Admin.
- إظهار رابط لوحة الإشراف فقط عندما يحتوي `/auth/me` على دور `PLATFORM_ADMIN`.
- إبقاء التفويض النهائي في Backend عبر `JwtAuthGuard` و`PermissionsGuard`.
- إضافة بحث الحسابات، مؤشرات النظام، التعليق المؤقت، إعادة التفعيل وسجل العمليات.
- منع صاحب صلاحية الإشراف من تعطيل حسابه بنفسه من endpoint تغيير الحالة.
- عدم توفير زر سريع لحالات `BLOCKED` و`DEACTIVATED`؛ تبقى لمسار مراجعة متخصص.
- إضافة smoke test مستقل يثبت رفض العضو العادي، نجاح صاحب الصلاحية، منع self-lockout وحفظ audit trail.
- إضافة Web release-readiness gate يثبت وجود الميزات الأساسية وCSRF والـallowlisted proxy وصلاحية رابط الإشراف.
- تحديث خارطة الطريق وREADME وعقد إصدار مستقل في `release/1.0-readiness.md`.

---

## Release 1.0 Blocking Conditions

لا يُعلن الإصدار 1.0 ولا يُرفع Web إلى `1.0.0` قبل إغلاق ما يلي:

1. نجاح جميع فحوص المرشح الحالي، ومنها `iOS Application Check` و`Release 1.0 Readiness`.
2. تحديد قرار التكافؤ Native لميزتي **نور باقٍ** و**سعد الأسرة**؛ تطبيق iOS v0.5.0 الحالي لا يوثق هاتين الواجهتين كميزات Native بعد.
3. توفير API إنتاجي عبر HTTPS ومراجعة TLS/reverse proxy.
4. تجهيز قاعدة بيانات الإنتاج والنسخ الاحتياطي والأسرار خارج المستودع.
5. تفعيل حماية `main` أو GitHub ruleset يمنع تجاوز الفحوص المطلوبة للإصدار.
6. إذا كان iPhone ضمن الإطلاق المتزامن: Apple Developer signing وbundle/entitlements وTestFlight/App Store review settings.
7. Remote APNs يبقى مؤجلًا حتى وجود production signing وpush credentials.

---

## Progress and Security Rules

- Every file is version controlled; historical migrations are immutable and database changes are incremental.
- Documentation is updated before implementation is declared complete.
- `main` must remain green before advancing milestones.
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
