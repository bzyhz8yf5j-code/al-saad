# App Store Privacy Handoff — السعد

هذا المستند يساعد في تعبئة App Privacy questionnaire ولا يستبدل مراجعة Production الفعلية قبل الإرسال.

## حقائق مصدرية مؤكدة
- `PrivacyInfo.xcprivacy` يعلن `NSPrivacyTracking=false` ولا يضع Tracking Domains.
- UserDefaults/AppStorage موثق كـ required-reason API لأغراض تفضيلات التطبيق.
- أسرار الجلسة والتوكنات على iPhone تحفظ في Keychain.
- الموقع يطلب بعد موافقة المستخدم لخدمات الصلاة/القبلة/قريب منك، وليس كسجل تتبع إعلاني.
- المستخدم يمكنه إنشاء محتوى اجتماعي ورسائل ومجالس وملفات ضمن الخدمة؛ لذلك لا يجوز اختيار «لا نجمع أي بيانات» بشكل عام.

## أسئلة يجب مطابقتها مع Production عند الإرسال
راجع كل فئة في App Store Connect مقابل ما هو مفعل فعلياً: معلومات الحساب، البريد/الهاتف إذا قدما، User Content، الرسائل، الصور المرفوعة، الموقع عند الاستخدام، ومعرفات داخلية لازمة للحساب والأمان.

لا تصنف أي بيانات على أنها Tracking ما لم تكن مرتبطة بتتبع المستخدم عبر تطبيقات/مواقع شركات أخرى. بنية السعد الحالية لا تعتمد IDFA أو advertisingIdentifier.

## قنوات مؤجلة في 1.0
- Remote APNs: DEFERRED.
- SMS OTP: DEFERRED.

إذا تغير القرار لاحقاً، راجع App Privacy وentitlements وسياسات الإشعارات قبل رفع build جديد.
