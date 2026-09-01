# مراجعة دفعة iPhone / TestFlight / App Store — 2026-09-02

## ما أُغلق في المصدر
- صفحة دعم عامة ثابتة على `/support` وربطها بالـsitemap والتنقل العام وFinal Production review.
- App Store metadata عربية أولية بروابط Production الحقيقية.
- Privacy handoff يمنع اختيار ادعاء «لا نجمع أي بيانات» بشكل غير صحيح.
- TestFlight device smoke يغطي الحساب والقرآن والصلاة والمجتمع والموقع والاتصال.
- Archive verification يفحص bundle/version/build/API/privacy/signature.
- App Store IPA export محلي صريح من دون رفع تلقائي.
- APNs وSMS OTP مؤجلان صراحة في 1.0 لتقليل الاعتماد على مزودات/credentials خارجية.
- iOS Application Check يستدعي TestFlight readiness gate من دون إنشاء Workflow جديد.

## ما يبقى خارج Git
Apple Team ID، certificates/provisioning، App Store Connect credentials/API keys، reviewer contact، screenshots، age rating، upload/processing وTestFlight device result.

## حدود الأمان
- لا secrets ولا API keys ولا provisioning profiles في المستودع.
- لا upload تلقائي إلى App Store Connect.
- لا Push Notifications entitlement ما دام Remote APNs مؤجلاً.
- النسخة تبقى 0.5.0 حتى قرار APPROVED النهائي.
