# PROJECT STATUS

## Project
Al-Saad Platform

---

## Current Milestone

**Release 1.0 Production Readiness Candidate**

حزمة الإشراف وجاهزية 1.0 والتكافؤ Native على iPhone أصبحت مدمجة في `main`. المرحلة الحالية تغلق متطلبات Production والتشغيل الفعلي قبل إعلان الإصدار الرسمي.

---

## Development Status

| Module | Status |
|---------|--------|
| Database | ✅ DB-1.0 through DB-2.5 active; migrations, seed idempotency, backup and restore validated |
| Quran Reference | ✅ Versioned Uthmani source + metadata with fixed SHA-256 checks, 114 سورة و6236 آية and coordinate integrity |
| Backend API | ✅ v1.13.0 foundation with auth, privacy, prayer, messaging, Majalis, Dua Box, Lasting Light, Saad Family, moderation and RBAC |
| Web | ✅ v0.5.0 feature baseline + Arabic supervision console + release-readiness gate |
| iOS | ✅ Native iPhone parity for سعد الأسرة and نور باقٍ merged through PR #28 after XcodeGen, Simulator build and XCTest passed |
| Supervision | ✅ Arabic «لوحة الإشراف» with Backend RBAC, account status safety and audit trail |
| Testing | ✅ Actions runners restored; PR #28 executed Checkout, native security, XcodeGen and XCTest successfully |
| Deployment | 🟡 Production fail-closed contract candidate active; real domains/TLS, production database/storage/secrets, branch protection and Apple signing remain operational blockers |

---

## Completed Product Gates

- شاشة البداية، قاعة النور، الصفحة الرئيسية، القرآن الكريم، بطاقة السعد.
- محراب السعد ومواقيت الصلاة والتنبيهات ومتطلبات العمل مع ضعف الإنترنت.
- مجالس السعد مع الدعوات والتسميع الصوتي والإشراف.
- صندوق الدعاء وسحابة الدعاء والخصوصية والإشراف.
- نور باقٍ على Web/Backend وNative iPhone، مع الصور المحمية وقراءة الفاتحة غير المكررة.
- سعد الأسرة على Web/Backend وNative iPhone، مع المساحات والدعوات والورد والإنجاز وإعداد التنبيه.
- الحسابات والخصوصية والحظر والجلسات والأجهزة والمراسلات والإشعارات.
- البلاغات والاعتراضات وقرارات الإشراف الآمنة للمستخدم المتأثر.
- مرجع القرآن العثماني المضمّن مع تحقق المصدر والمحتوى والحدود.
- لوحة الإشراف العربية مع صلاحيات Backend والبحث والتعليق المؤقت وإعادة التفعيل وسجل العمليات.

---

## Native iPhone parity

PR #28 دُمج في `main` بعد نجاح:

- `Release 1.0 Readiness`.
- Native security and routing gate.
- XcodeGen project generation.
- iPhone Simulator selection/build.
- XCTest بما فيه `ReleaseParityModelsTests`.

التكافؤ Native يشمل **سعد الأسرة** و**نور باقٍ** مع بقاء التفويض والحظر والملكية وidempotency في Backend وعدم اعتبار الواجهة حدًا أمنيًا.

---

## Actions runner state

**Actions runners restored.**

بعد استنفاد 3,000 دقيقة شهرية في المستودع الخاص كانت jobs تنتهي قبل `Checkout`. بعد تعديل ميزانية Actions عاد GitHub-hosted runner إلى التنفيذ الفعلي، ونجحت بوابات PR #28 بما فيها macOS/XCTest. يجب إبقاء الاستهلاك مضبوطًا؛ فحص iOS الثقيل يعمل فقط عند تغييرات `ios/**` أو workflow نفسه.

---

## Production Readiness Candidate

المرشح الحالي يضيف:

- فصل صريح بين `local` و`staging` و`production`.
- Backend fail-closed يمنع Production مع CORS غير HTTPS، قاعدة loopback، storage مؤقت، delivery test mode أو أسرار ناقصة/مكررة/placeholder.
- Web fail-closed يفرض API HTTPS عند `/api/v1` وSite origin عام وCSRF secret قوي وغير placeholder.
- `Production Configuration Check` مستقل على Ubuntu.
- قوالب Production بلا أسرار ووثيقة `deploy/PRODUCTION_READINESS.md`.
- سياسة `deploy/MAIN_BRANCH_PROTECTION.md` لتفعيل حماية `main` بصورة لا تتعارض مع path filters.

---

## Release 1.0 Blocking Conditions

لا يُعلن الإصدار 1.0 ولا تُرفع أرقام Web/iOS إلى `1.0.0` قبل إغلاق ما يلي:

1. نجاح أحدث Web/Backend/Database/Staging/Production/iOS/Release gates على مرشح الدمج.
2. تحديد Web origin وAPI origin فعليين وربط DNS وTLS/HTTPS.
3. تجهيز PostgreSQL إنتاجي، migrations، backup دوري وrestore drill.
4. تركيب تخزين دائم للصور والملفات خارج `/tmp`.
5. توليد JWT/2FA/notification-worker/CSRF secrets مستقلة وحفظها خارج المستودع.
6. تفعيل حماية `main` أو ruleset ومنع bypass العادي للفحوص.
7. إذا كان iPhone ضمن الإطلاق المتزامن: Apple Developer signing وbundle/entitlements وTestFlight/App Store settings.
8. Remote APNs يبقى مؤجلًا حتى production signing وpush credentials واختبار الاستلام الحقيقي.

---

## Progress and Security Rules

- Every file is version controlled; historical migrations are immutable and database changes are incremental.
- `main` must be green at the code-execution level before announcing a release.
- Backup archives, credentials, signing keys and production secrets must never be committed to Git.
- Protected API routes validate JWT and active persisted session; authorization remains server-side.
- Web auth tokens remain in server-set HttpOnly cookies; refresh rotation is server-side only.
- State-changing Web routes validate origin and signed CSRF protection where migrated.
- Blocking, messaging, group/family invitation permissions, moderation and ownership remain server-side controls.
- Family details are readable only by accepted members; family owner controls invitations, shared wird and reminder settings.
- Memorial photos remain `PROTECTED` and use authenticated privacy-aware routes.
- iOS access/refresh tokens live only in Keychain; device identity is random and Keychain-backed.
- Native memorial photos must never be persisted as public URLs by the client.
- APNs, TestFlight and production builds require reviewed Apple signing plus production HTTPS API settings.
- A supervision account cannot disable its own access through the quick account-status endpoint.

---

## First-Release Prayer Requirement

**مواقيت ومنبّه الصلاة في محراب السعد** متطلب إلزامي للنسخة الأولى ويشمل تحديد الموقع أو المدينة، الصلاة القادمة، التنبيه الفردي لكل صلاة، خيارات قبل الأذان وعند الوقت، إعداد طريقة الحساب، وضع السعد الخفيف والعمل مع ضعف الإنترنت.

Reference: `docs/requirements/FIRST_RELEASE_PRAYER_TIMES.md`.

---

## Quran Data Boundary

مرجع القرآن الحالي ليس placeholder. `backend/prisma/quran-reference-seed.ts` يتحقق من SHA-256 ثابت ومن 114 سورة و6236 آية و30 جزءًا و604 صفحات وحدود المرجع قبل اعتماد البيانات المخزنة.

---

## Release Contract

المرجع التنفيذي للإطلاق: `release/1.0-readiness.md`.

---

## Last Updated

2026-08-29
