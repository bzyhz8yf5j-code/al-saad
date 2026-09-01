# Launch Surface, Privacy & Accessibility Review — 2026-09-01

## Scope

هذه الدفعة لا تضيف خدمة اجتماعية جديدة ولا تغيّر Backend/DB. هدفها إغلاق طبقة الإطلاق العامة حول الموقع والتطبيق: ماذا يظهر لمحركات البحث، ما الذي يبقى خاصاً، كيف يظهر رابط السعد عند المشاركة، وما الحد الأدنى المعلن للخصوصية وإتاحة الاستخدام.

## Web public surface

- `alsaad.app` هو الأصل canonical.
- إضافة Web App Manifest عربي RTL بهوية السعد المعتمدة.
- إضافة Open Graph image محلي من Next.js من دون خدمة صور خارجية.
- Sitemap محدود للصفحات العامة فقط: `/`, `/about`, `/privacy`.
- Robots boundary يمنع مسارات الحساب والعضوية وAPI من الزحف.
- Login/Register ومساحات العضو تحمل `noindex / nofollow / nocache` على مستوى metadata أيضاً.
- إضافة صفحة «عن السعد» العامة وموضع واضح لصيغة الوقف.
- إضافة ملخص خصوصية عام يشرح الحساب والجلسات والموقع والوسائط والرسائل والتنبيهات والتتبع.
- ربط «عن السعد» و«الخصوصية» من الصفحة الرئيسية والتذييل.

## Accessibility

### Web

- Focus ring واضح للعناصر التفاعلية.
- حد لمس أساسي 44px للأزرار الرئيسية.
- `forced-colors` للمستخدمين الذين يعتمدون أوضاع التباين الإجباري.
- `prefers-reduced-motion` يوقف الحركات الانتقالية الزائدة.
- صفحات المعلومات متجاوبة وتستخدم نفس متغيرات Light/Dark المعتمدة.

### iPhone

- التصميم المشترك يقرأ `accessibilityReduceMotion` ويوقف scale animation عند الحاجة.
- الخلفية تحترم `accessibilityReduceTransparency` وتقلل المؤثرات الشعاعية.
- حدود الأزرار تصبح أوضح عند `accessibilityDifferentiateWithoutColor`.
- لا تغيير على ألوان الهوية أو الشعار المعتمد.

## iOS privacy manifest

- إضافة `PrivacyInfo.xcprivacy` مع `NSPrivacyTracking = false`.
- لا Tracking Domains.
- توثيق استخدام UserDefaults لتفضيلات التطبيق بسبب `@AppStorage` عبر required-reason API `CA92.1`.
- لا إعلان أن التطبيق «لا يجمع أي بيانات» لأن الحساب والمحتوى يحتاجان بيانات فعلية؛ App Store privacy questionnaire يبقى بند إصدار مستقل ويجب تعبئته وفق Production الفعلي.
- gate المصدر يستمر بمنع `ASIdentifierManager`, `advertisingIdentifier`, و`identifierForVendor` في الشفرة الأصلية.

## Quality gates

- Web Release Readiness يستدعي `launch-surface-gate.mjs` للتحقق من manifest/robots/sitemap/canonical/noindex/About/Privacy/accessibility.
- iOS foundation gate يستدعي `privacy-accessibility-gate.sh` للتحقق من privacy manifest وتفضيلات الإتاحة.
- لا Workflow جديد ولا Re-run يدوي مطلوب لهذه الدفعة.

## Release boundary

هذه الدفعة لا تغيّر قرار 1.0 من `PENDING` إلى `APPROVED`. ما زال قرار الإطلاق النهائي يعتمد على الحواجز التشغيلية المسجلة: backup/restore حقيقي، نطاق Web/iPhone، Apple signing/TestFlight إذا كان iPhone ضمن الإطلاق، وقرارات APNs/SMS OTP والمراجعة النهائية للإنتاج.
