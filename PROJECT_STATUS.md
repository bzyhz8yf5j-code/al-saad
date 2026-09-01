# PROJECT STATUS

## Project
Al-Saad Platform

## Current Milestone

**Release 1.0 Production Readiness Candidate**

الميزات الأساسية، الإشراف، تكافؤ iPhone Native، ربط Production، وحماية `main` مدمجة ومتحققة. العمل المتبقي قبل إعلان 1.0 أصبح محصورًا في قرارات وإجراءات الإطلاق النهائية بالدرجة الأولى.

## Development Status

| Module | Status |
|---|---|
| Database | ✅ DB-1.0 through DB-3.1 (DB-2.5 release marker preserved); username/phone identity fields, mosque map, Saad Seed, migrations, seed idempotency and recovery gates validated |
| Quran Reference | ✅ Versioned Uthmani source; 114 سورة و6236 آية و604 صفحات with integrity checks |
| Backend API | ✅ Production-ready foundation, username/email/phone sign-in, security and member-service contracts, Nearby mosque map and Saad Seed review workflow |
| Web | ✅ Arabic-first member experience, full Mushaf + ayah modes, Qibla, stories, Khatmah, account/privacy, active service spaces, Community groups, Nearby mosque map and بذرة السعد |
| iOS | ✅ Native iPhone parity for core member flows, flag-based phone auth, full Mushaf reader, Qibla compass, prayer alerts, سعد الأسرة، نور باقٍ، حالات الأعضاء، «قريب منك» و«بذرة السعد» |
| Testing | ✅ Actions runners restored; Web/Backend/DB/Staging/Production/iOS/Release gates execute real runner steps |
| Deployment | ✅ Render Web/API + Supabase production wiring; HTTPS readiness/database/Web security live smoke passed |
| Persistent storage | ✅ Production verification completed without merging verification-only code |
| Main protection | ✅ Active ruleset verified on `main`; PR requirement, deletion/force-push protection and release gate validated; Issue #31 closed |

## Completed Product Gates

- الحسابات والخصوصية والأجهزة والجلسات والحظر والمراسلات.
- التسجيل والدخول بالبريد أو رقم الهاتف، مع بقاء اسم المستخدم خيار دخول مستقل؛ واجهة الهاتف تعرض علم الدولة ومفتاحها والعراق هو الافتراضي، وتُوحّد الأرقام إلى صيغة E.164 لمنع التكرار.
- الأعمدة الفعلية `phone` و`normalizedPhone` و`phoneVerifiedAt` موجودة مسبقًا في الهوية، وOTP الهاتف متاح في Backend للحسابات المصادقة دون إضافة مخطط موازٍ جديد.
- القرآن الكريم: وضع المصحف الكامل صفحة بصفحة (604 صفحات) بالإضافة إلى وضع الآيات، مع حفظ آخر موضع وعلامات Web واستمرار موضع القراءة على iPhone.
- الورد، ختمة السعد، محراب السعد ومواقيت الصلاة.
- «قبلة السعد»: حساب اتجاه الكعبة محليًا من الإحداثيات؛ Web يستخدم Geolocation/DeviceOrientation عند توفرهما، وiPhone يستخدم CoreLocation والبوصلة مع إرشاد الدقة والمعايرة دون API اتجاه مدفوع.
- تنبيهات الصلاة المحلية على iPhone تستمر بعد إغلاق التطبيق للمواقيت المجدولة وتدعم وقت الصلاة/قبلها بحسب إعدادات المستخدم.
- مجالس السعد، صندوق الدعاء، نور باقٍ، سعد الأسرة.
- مجتمع السعد: الحالات الفعالة ومجموعات القرآن والدعوات والانضمام المفتوح عبر واجهة Web حقيقية.
- «قريب منك / أثر المكان»: خريطة مساجد مجتمعية، بحث اختياري بحسب الموقع، إضافة مسجد، منع التكرار القريب، وتأكيد مجتمعي من 3 أعضاء دون إنشاء سجل موقع شخصي للحساب.
- Native iPhone «قريب منك»: MapKit، إذن موقع one-shot اختياري، قائمة/خريطة للمساجد، إضافة موقع وتأكيد مجتمعي مع الحفاظ على حدود الخصوصية.
- «بذرة السعد»: إرسال فكرة من العضو، حد يومي ومنع التكرار، متابعة حالة المراجعة، صلاحيات مراجعة مستقلة، وإظهار الأفكار المعتمدة للمجتمع دون كشف بيانات شخصية للمرسل.
- Native iPhone «بذرة السعد»: إرسال الفكرة، متابعة الحالة وملاحظة المراجع، وعرض الأفكار المعتمدة المجهولة الهوية من داخل مجتمع السعد.
- حالات الأعضاء/الستوري: «نشر | دعاء»، زر `+` على صورة الحساب، نص وصورة وفيديو، 24 ساعة، مشاهدات فريدة وقائمة مشاهدين للمالك، حذف المالك، احترام PRIVATE والحظر.
- Native iPhone parity لــسعد الأسرة ونور باقٍ وحالات الأعضاء بعد XcodeGen/Simulator/XCTest.
- لوحة الإشراف العربية وصلاحيات RBAC والتدقيق.
- مرجع القرآن العثماني المتحقق منه.
- Backend/Web Production fail-closed contracts وProduction Configuration Check.
- Production Live Smoke على Render/Supabase: HTTPS وAPI readiness/database وWeb HTML/security headers.
- حماية `main` الفعلية والتحقق منها عبر PR اختبار مستقل.
- iOS Release configuration تفصل Debug localhost عن Release وتطلب HTTPS Production + Apple Team ID قبل الأرشفة.

## Member Status / Story Contract

- «حالتي» هي أول عنصر، وزر `+` مستقل فوق صورة الحساب لإضافة حالة جديدة.
- النوعان المعتمدان: `POST` = «نشر»، و`PRAYER` = «دعاء».
- الحالة تدعم النص، أو صورة، أو فيديو مع تعليق اختياري؛ حد الوسائط 25MB.
- أنواع الصور المعتمدة: JPEG وPNG وWebP؛ وأنواع الفيديو: MP4 وMOV وWebM.
- وسائط الستوري تحفظ كملفات `PROTECTED` ولا تُقرأ إلا عبر مسار الحالة بعد تحقق الخصوصية والحظر.
- كل عضو يُحسب كمشاهدة واحدة فقط لكل حالة.
- عدد المشاهدات وقائمة المشاهدين متاحان لصاحب الحالة فقط.
- الحالة الفعالة تختفي بعد 24 ساعة.
- حساب `PRIVATE` لا يظهر في feed الآخرين، وعلاقات الحظر مستبعدة من feed وتمنع الوصول للوسائط.

## Saad Seed Contract

- الاسم المعتمد في الواجهة: «بذرة السعد».
- كل بذرة تبدأ بحالة `SUBMITTED` وتبقى خاصة بصاحبها والمراجعين أثناء المراجعة.
- الحد التشغيلي: 3 أفكار خلال 24 ساعة لكل عضو، مع منع إعادة نفس الفكرة خلال 7 أيام.
- حالات المراجعة: `SUBMITTED` و`APPROVED` و`REJECTED`.
- الأفكار المعتمدة فقط تظهر للمجتمع.
- العرض المجتمعي لا يكشف اسم أو معرف صاحب الفكرة؛ يظهر أنها «فكرة من عضو في السعد».
- صلاحيات المراجعة مستقلة: `seeds.read` و`seeds.manage`، وتُسجل قرارات المراجعة في Audit Log.
- Web وNative iPhone يستهلكان نفس Backend contract ولا يطبقان حدود المراجعة محليًا بديلاً عن الخادم.

## Release 1.0 Remaining Decisions / Conditions

لا تُرفع أرقام Web/iOS إلى `1.0.0` ولا يُعلن الإصدار النهائي قبل إكمال ما ينطبق من الآتي:

1. تثبيت قرار الإطلاق الرسمي وتاريخ/وسم الإصدار.
2. تسجيل دليل تشغيلي نهائي لسياسة Production backup/restore drill إذا لم يكن موثقًا خارج Git بعد.
3. Apple signing وTestFlight/App Store إذا كان iPhone ضمن الإطلاق المتزامن.
4. Push credentials/APNs فقط إذا تقرر إدراج Remote Push في نفس الإطلاق؛ تنبيهات الصلاة المحلية لا تعتمد على APNs.
5. إذا أُعلن SMS كجزء من تجربة الإطلاق، تأكيد مزود الرسائل وOTP الهاتف في Production؛ التسجيل/الدخول بكلمة المرور لا يعتمد على مزود SMS بحد ذاته.
6. تنفيذ مراجعة إطلاق نهائية على العناوين الحقيقية ثم إنشاء tag/release فقط بعد بقاء البوابات خضراء.

## Security Rules

- `main` محمي ويجب أن يبقى أخضر على مستوى التنفيذ الفعلي.
- الأسرار ومفاتيح signing والنسخ الاحتياطية لا تُحفظ في Git.
- التفويض والملكية والحظر وidempotency تبقى server-side.
- Web auth في HttpOnly cookies مع CSRF لمسارات التعديل.
- iOS tokens وdevice identity في Keychain.
- أرقام الهاتف تُطبّع إلى E.164، ولا تُستخدم حالة التحقق `phoneVerifiedAt` كادعاء قبل نجاح OTP فعلي.
- موقع القبلة يُستخدم لحظيًا على الجهاز/المتصفح ولا يضيف سجل موقع شخصي جديد للحساب.
- Memorial media وMember Status media تبقى `PROTECTED`.
- Release iPhone API يجب أن يكون public HTTPS عند `/api/v1`; HTTP مسموح فقط للloopback في Debug.
- Production live smoke للقراءة فقط ولا ينفذ mutations.

## First-Release Prayer Requirement

**مواقيت ومنبّه الصلاة في محراب السعد** متطلب للنسخة الأولى. المرجع: `docs/requirements/FIRST_RELEASE_PRAYER_TIMES.md`. قبلة السعد إضافة محلية مستقلة ولا تعتمد على صحة جدول الصلاة أو API مدفوع.

## Quran Data Boundary

مرجع القرآن الحالي ليس placeholder. المصدر يتحقق من SHA-256 ومن 114 سورة و6236 آية و30 جزءًا و604 صفحات. وضع المصحف الكامل يستهلك نفس النص العثماني الموثق ولا يحتفظ بنسخة نصية بديلة.

## Release Contract

- المرجع التنفيذي: `release/1.0-readiness.md`.
- قائمة الإغلاق التشغيلي: `release/1.0-final-checklist.md`.

## Release Baseline Marker

2026-08-29

## Last Updated

2026-09-01
