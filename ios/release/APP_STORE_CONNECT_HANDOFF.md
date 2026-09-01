# Al-Saad App Store Connect Handoff

هذا الملف يجهز الإدخال إلى App Store Connect ولا يحاول رفع التطبيق أو إنشاء credentials.

## الهوية الثابتة
- App name: `السعد`
- Bundle ID: `org.alsaad.app`
- Platform: iPhone / iOS 17+
- Primary language: Arabic
- Privacy policy: `https://alsaad.app/privacy`
- Support: `https://alsaad.app/support`
- Marketing: `https://alsaad.app`

## قبل إنشاء أول TestFlight build
1. فعّل App ID المطابق `org.alsaad.app` في Apple Developer.
2. استخدم Apple Team ID خارج Git.
3. شغّل `release-signing-gate.sh` ثم `archive-release.sh`.
4. تأكد أن `verify-release-archive.sh` ينجح على الـxcarchive.
5. صدّر IPA محلياً عبر `export-app-store-ipa.sh` عند الحاجة.
6. ارفع الـarchive/IPA إلى App Store Connect يدوياً أو بأداة Apple مخولة؛ لا تضع API keys في المستودع.
7. بعد Processing، اختبر build نفسه عبر TestFlight على جهاز حقيقي.

## إعدادات 1.0 الحالية
- Remote APNs: `DEFERRED`.
- SMS OTP verification: `DEFERRED`.
- تنبيهات الصلاة المحلية تبقى ضمن 1.0.
- دخول الهاتف + كلمة المرور يبقى ضمن 1.0.
- لا تضف Push Notifications capability أو `aps-environment` لهذا المرشح ما دام APNs مؤجلاً.

## ما لا ينفذ آلياً
Apple Developer membership، certificates/profiles، App Store Connect agreements، tax/banking إن انطبقت، age rating، screenshots، reviewer contact، TestFlight upload، والموافقة النهائية من Apple تبقى إجراءات خارجية.
