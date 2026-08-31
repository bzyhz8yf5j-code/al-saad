# PROJECT STATUS

## Project
Al-Saad Platform

## Current Milestone

**Release 1.0 Production Readiness Candidate**

الميزات الأساسية، الإشراف، تكافؤ iPhone Native، وعقود Production source-side مدمجة. العمل المتبقي للإطلاق أصبح تشغيليًا خارجيًا بالدرجة الأولى.

## Development Status

| Module | Status |
|---|---|
| Database | ✅ DB-1.0 through DB-2.8 (DB-2.5 release marker preserved); migrations, seed idempotency, backup/restore validated |
| Quran Reference | ✅ Versioned Uthmani source; 114 سورة و6236 آية with integrity checks |
| Backend API | ✅ v1.13.0 foundation and production fail-closed environment contract |
| Web | ✅ v0.5.0 baseline, Arabic supervision, member story text/media/viewers, release gates and security response headers |
| iOS | ✅ Native parity for سعد الأسرة ونور باقٍ وحالات الأعضاء بما فيها الصور/الفيديو والمشاهدات; Release API/signing/archive contract prepared |
| Testing | ✅ Actions runners restored; Web/Backend/DB/Staging/Production/iOS/Release gates execute real runner steps |
| Deployment | 🟡 Source-side production hardening ready; real DNS/TLS/database/storage/secrets/live smoke remain external |
| Main protection | 🔴 `protected: false`; tracked by Issue #31 and remains No-Go |

## Completed Product Gates

- 0.1 و0.5 الأساسية، محراب السعد، الحسابات والخصوصية والحظر والجلسات والمراسلات.
- مجالس السعد، صندوق الدعاء، نور باقٍ، سعد الأسرة.
- حالات الأعضاء/الستوري: «نشر | دعاء»، زر + على صورة الحساب، نص وصورة وفيديو، عرض 24 ساعة، مشاهدات فريدة وقائمة مشاهدين للمالك، حذف المالك، احترام PRIVATE والحظر، وتكافؤ Web + iPhone.
- Native iPhone parity لــسعد الأسرة ونور باقٍ وحالات الأعضاء بعد XcodeGen/Simulator/XCTest.
- لوحة الإشراف العربية وصلاحيات RBAC والتدقيق.
- مرجع القرآن العثماني المتحقق منه.
- Backend/Web Production fail-closed contracts.
- `Production Configuration Check` وRelease/Web/Backend/DB/Staging/iOS gates.
- Production live smoke يدوي GET-only يفحص HTTPS و`health/ready` وقاعدة البيانات وWeb security headers.
- iOS Release configuration تفصل Debug localhost عن Release، وتطلب HTTPS Production + Apple Team ID قبل الأرشفة.

## Member Status / Story Contract

- «حالتي» هي أول عنصر، وزر `+` مستقل فوق صورة الحساب لإضافة حالة جديدة.
- النوعان المعتمدان: `POST` = «نشر»، و`PRAYER` = «دعاء».
- الحالة تدعم النص، أو صورة، أو فيديو مع تعليق اختياري؛ حد الوسائط 25MB.
- أنواع الصور المعتمدة: JPEG وPNG وWebP؛ وأنواع الفيديو: MP4 وMOV وWebM.
- وسائط الستوري تحفظ كملفات `PROTECTED` ولا تُقرأ إلا عبر مسار الحالة بعد تحقق الخصوصية والحظر.
- كل عضو يُحسب كمشاهدة واحدة فقط لكل حالة، حتى لو فتحها أكثر من مرة.
- عدد المشاهدات وقائمة المشاهدين متاحان لصاحب الحالة فقط.
- الحالة الفعالة تختفي من واجهات الأعضاء بعد 24 ساعة.
- حساب `PRIVATE` لا يظهر في feed الآخرين ولا يمكنهم قراءة وسائطه أو تسجيل مشاهدة، لكن صاحبه يبقى قادرًا على رؤية حالته في `/statuses/me`.
- علاقات الحظر مستبعدة من feed وتمنع الوصول لوسائط الحالة، وحذف الحالة محصور بصاحبها.

## Release 1.0 Blocking Conditions

لا يُعلن الإصدار 1.0 ولا تُرفع أرقام Web/iOS إلى `1.0.0` قبل:

1. نشر Web/API فعليًا على DNS وTLS/HTTPS إنتاجي.
2. تجهيز PostgreSQL إنتاجي وتطبيق migrations وسياسة backup وrestore drill.
3. تركيب تخزين دائم للصور/الملفات.
4. توليد وحفظ أسرار Production خارج Git.
5. نجاح workflow `Production Live Smoke` على العناوين الحقيقية.
6. تفعيل حماية `main` / ruleset وإغلاق Issue #31 بعد تحقق فعلي فقط.
7. Apple signing وTestFlight/App Store إذا كان iPhone ضمن الإطلاق المتزامن.
8. Push credentials/APNs إذا تقرر إدراج Remote Push في نفس الإطلاق.
9. تسجيل قرار الإصدار الرسمي ثم فقط تغيير أرقام النسخ.

## Security Rules

- `main` يجب أن يبقى أخضر على مستوى التنفيذ الفعلي.
- الأسرار ومفاتيح signing والنسخ الاحتياطية لا تُحفظ في Git.
- التفويض والملكية والحظر وidempotency تبقى server-side.
- Web auth في HttpOnly cookies مع CSRF للحالات المهاجرة.
- iOS tokens وdevice identity في Keychain.
- Memorial media وMember Status media تبقى `PROTECTED`.
- Release iPhone API يجب أن يكون public HTTPS عند `/api/v1`; HTTP مسموح فقط للloopback في Debug.
- Production live smoke للقراءة فقط ولا ينفذ mutations.

## First-Release Prayer Requirement

**مواقيت ومنبّه الصلاة في محراب السعد** متطلب للنسخة الأولى. المرجع: `docs/requirements/FIRST_RELEASE_PRAYER_TIMES.md`.

## Quran Data Boundary

مرجع القرآن الحالي ليس placeholder. المصدر يتحقق من SHA-256 ومن 114 سورة و6236 آية و30 جزءًا و604 صفحات.

## Release Contract

المرجع التنفيذي: `release/1.0-readiness.md`.

## Release Baseline Marker

2026-08-29

## Last Updated

2026-08-31
