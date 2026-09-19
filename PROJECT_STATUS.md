# PROJECT STATUS

## Project
Al-Saad Platform

## Current Milestone

**Release 1.0 Production Readiness Candidate**

المنتج الأساسي، الإشراف، تكافؤ iPhone Native، Production، وحماية `main` مدمجة ومتحققة. بعد إغلاق آخر مساحات Web الفعلية، المتبقي قبل إعلان 1.0 أصبح تشغيلياً بالدرجة الأولى وليس بناء ميزات أساسية جديدة.

## Development Status

| Module | Status |
|---|---|
| Database | ✅ DB-1.0 through DB-3.1 (DB-2.5 release marker preserved); username/phone identity, mosque map, Saad Seed, migrations, seed idempotency and recovery gates validated |
| Quran Reference | ✅ Versioned Uthmani source; 114 سورة و6236 آية و604 صفحات with integrity checks |
| Backend API | ✅ Production foundation, username/email/phone sign-in, security/member services, Nearby mosque map, Saad Seed review workflow |
| Web | ✅ Arabic-first release surface; full Mushaf + ayah modes, Qibla, prayer, stories, Khatmah, privacy, Community, Nearby, Saad Seed, impact journey, وقفة/رحمات/دار/مكتبة السعد |
| iOS | ✅ Native parity for core member flows; flag-based phone auth, full Mushaf, Qibla compass, prayer alerts, Family, Lasting Light, member stories, Nearby, Saad Seed and impact journey |
| Testing | ✅ Actions runners restored; Web/Backend/DB/Staging/Production/iOS/Release gates execute real runner steps |
| Deployment | ✅ Render Web/API + Supabase production wiring; HTTPS readiness/database/Web security live smoke passed |
| Persistent storage | ✅ Production restart verification completed |
| Main protection | ✅ Active `Protect main` ruleset; PR requirement, deletion/force-push protection and required release context verified; Issue #31 closed |

## Completed Product Gates

### الحساب والهوية
- التسجيل والدخول باسم المستخدم أو البريد أو رقم الهاتف + كلمة المرور.
- اختيار الدولة للهاتف يعرض العلم + الاسم + المفتاح، والعراق `🇮🇶 +964` افتراضي.
- `phone` و`normalizedPhone` و`phoneVerifiedAt` موجودة، والأرقام موحدة E.164.
- OTP الهاتف موجود في Backend لكن SMS Production لا يُعلن قبل مزود واختبار حقيقي.
- الحساب والخصوصية والأجهزة والجلسات والحظر والمراسلات.

### القرآن والصلاة
- مرجع عثماني متحقق: 114 سورة و6236 آية و30 جزءاً و604 صفحات.
- مصحف كامل صفحة بصفحة + وضع الآيات، مع حفظ الموضع والعلامات.
- الورد، ختمة السعد، آية رافقتني.
- محراب السعد ومواقيت الصلاة.
- قبلة السعد محلياً من الإحداثيات على Web/iPhone بلا API اتجاه مدفوع.
- تنبيهات الصلاة المحلية على iPhone تعمل بعد إغلاق التطبيق للمواقيت المجدولة.

### المجتمع والرحمة
- مجالس السعد، صندوق الدعاء، سحابة الدعاء، نور باقٍ، سعد الأسرة.
- مجتمع السعد: دليل الأعضاء والتواصل الآمن والخدمات المجتمعية الفريدة، بينما الحالات تبقى في الرئيسية والمجالس/رحمات/الأسرة في وجهاتها الأصلية.
- قريب منك / أثر المكان: خريطة مساجد، إضافة، منع تكرار قريب، 3 تأكيدات مجتمعية، من دون سجل موقع شخصي.
- Native iPhone قريب منك عبر MapKit وone-shot location.
- بذرة السعد: إرسال ومراجعة وصلاحيات مستقلة وAudit Log وعرض مجهول الهوية للأفكار المعتمدة على Web/iPhone.

### رحلة الأثر
- بطاقة السعد مصدر التقدم الشخصي.
- الإنجازات المفتوحة وقيد التقدم.
- تقرير أثر السعد شخصي ولا ينشر تلقائياً.
- Web وiPhone يستخدمان عقد `/saad-card/me` نفسه كمصدر حقيقة.

### آخر مساحات Web
- وقفة السعد: وقفة يومية حيادية مرتبطة بخدمة فعلية ومشاركة Web/clipboard.
- رحمات السعد: بوابة إلى خدمات الدعاء والذكرى الأصلية من دون نسخ حالة.
- دار السعد: بيت وصول للقرآن واليوم والمجالس والمجتمع والمكتبة.
- مكتبة السعد: فهرس داخلي ببحث عربي وتصفية لمساحات السعد الفعلية.
- القسم المعلن `متاح الآن` لا يُسمح له بالسقوط إلى Preview ذي أزرار معطلة.

### الإشراف والإطلاق
- لوحة الإشراف العربية وRBAC/Audit.
- Backend/Web Production fail-closed contracts وProduction Configuration Check.
- Production Live Smoke ناجح على Render/Supabase.
- persistent storage restart verification ناجح.
- `Protect main` Ruleset فعّال وrequired context الثابت هو `Verify release contract and required gates`.
- iOS Release يفصل Debug localhost عن Release HTTPS + Apple Team ID.

## Member Status / Story Contract

- «حالتي» أول عنصر، وزر `+` لإضافة حالة.
- `POST` = نشر، `PRAYER` = دعاء.
- نص/صورة/فيديو مع تعليق اختياري، حد الوسائط 25MB.
- JPEG/PNG/WebP وMP4/MOV/WebM.
- الملفات `PROTECTED` وتُقرأ بعد الخصوصية والحظر.
- مشاهدة فريدة لكل عضو، والقائمة للمالك فقط.
- تنتهي الحالة بعد 24 ساعة، PRIVATE والحظر مستبعدان من feed.

## Saad Seed Contract

- الاسم المعتمد «بذرة السعد».
- `SUBMITTED` ثم `APPROVED` أو `REJECTED`.
- 3 أفكار/24 ساعة ومنع تكرار نفس الفكرة 7 أيام.
- المعتمد فقط يظهر للمجتمع من دون كشف صاحب الفكرة.
- `seeds.read` و`seeds.manage` مع Audit Log.
- Web/iPhone يستهلكان عقد Backend نفسه.

## Release 1.0 Remaining Decisions / Conditions

لا تُرفع Web/iOS إلى `1.0.0` ولا يُعلن الإصدار قبل ما ينطبق من:

1. Production backup/restore drill حقيقي إلى قاعدة معزولة مع مرجع دليل غير سري.
2. تثبيت نطاق الإطلاق: Web فقط أو Web + iPhone.
3. Apple signing + Archive + TestFlight/device smoke إذا كان iPhone ضمن يوم الإطلاق.
4. قرار Remote APNs: INCLUDED أو DEFERRED؛ تنبيهات الصلاة المحلية لا تعتمد عليه.
5. قرار SMS OTP: INCLUDED أو DEFERRED؛ تسجيل/دخول الهاتف بكلمة المرور لا يعتمد على SMS provider.
6. Final Production review.
7. ملء `release/1.0-launch-decision.md` وتحويله من PENDING إلى APPROVED في PR الإصدار النهائي فقط.
8. إنشاء `v1.0.0` من commit أخضر ومحمي بعد الدمج.

## Security Rules

- `main` محمي ويجب أن يبقى required release context أخضر.
- الأسرار وApple credentials والbackups لا تحفظ في Git.
- التفويض والملكية والحظر وidempotency server-side.
- Web auth في HttpOnly cookies + CSRF لمسارات التعديل.
- iOS tokens/device identity في Keychain.
- E.164 للهاتف، ولا يُدّعى phone verification قبل OTP فعلي.
- الموقع يستخدم لحظياً للقبلة/قريب منك ولا ينشئ سجل تتبع شخصي.
- Memorial وMember Status media تبقى `PROTECTED`.
- Release iPhone API public HTTPS عند `/api/v1`; HTTP فقط loopback Debug.
- Production live smoke قراءة فقط.

## First-Release Prayer Requirement

**مواقيت ومنبّه الصلاة في محراب السعد** متطلب للنسخة الأولى. المرجع: `docs/requirements/FIRST_RELEASE_PRAYER_TIMES.md`. قبلة السعد إضافة محلية مستقلة.

## Quran Data Boundary

مرجع القرآن ليس placeholder: SHA-256 + 114 سورة + 6236 آية + 30 جزءاً + 604 صفحات. المصحف الكامل يستهلك النص العثماني نفسه ولا يحتفظ بنسخة بديلة.

## Release Contract

- المرجع التنفيذي: `release/1.0-readiness.md`.
- قائمة الإغلاق: `release/1.0-final-checklist.md`.
- قرار الإطلاق: `release/1.0-launch-decision.md`.

## Release Baseline Marker

2026-08-29

## Last Updated

2026-09-19
