# عائلة شعار السعد

هذه الملفات هي المصدر التنفيذي المعتمد للويب وiPhone.

| الملف | الاستخدام |
|---|---|
| `web/public/brand/al-saad-approved-logo-v2.png` | نسخة عرض شفافة محسّنة للويب (720px) لتقليل التحميل |
| `web/public/brand/al-saad-approved-logo-master.png` | النسخة الرئيسية الشفافة كاملة الدقة للحفظ والمواد العامة |
| `web/public/brand/al-saad-app-icon-192.png` | أيقونة PWA صغيرة |
| `web/public/brand/al-saad-app-icon-512.png` | أيقونة PWA وmaskable |
| `web/public/brand/al-saad-app-icon-1024.png` | مصدر أيقونة Apple عالي الدقة |
| `web/public/brand/al-saad-monochrome-gold.png` | نسخة ذهبية أحادية للطباعة والختم |
| `ios/AlSaad/Resources/AlSaadApprovedLogo.png` | الشعار الكامل داخل تطبيق iPhone |
| `ios/AlSaad/Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png` | AppIcon لتطبيق iPhone |

## قواعد ثابتة

- لا يعاد رسم كلمة «السعد».
- لا تستخدم أيقونة التطبيق داخل الشاشات بديلاً عن الشعار الكامل.
- لا تضاف عبارة الوقف إلى الشعار الرئيسي.
- النسخة الوقفية الرسمية تنفذ لاحقاً بعد تثبيت نص العبارة حرفياً.
- SVG النهائي يحتاج تتبعاً متجهياً يدوياً؛ التحويل الآلي غير معتمد.


## الأداء
- الويب يحمل نسخة العرض المحسّنة بحجم يقارب 90KB بدلاً من تحميل ملف الـMaster الذي يقارب 1MB.
- النسخة المحسّنة مشتقة من الـMaster نفسه ولا تغيّر التكوين أو الألوان.
- يحتفظ تطبيق iPhone بالنسخة كاملة الدقة داخل الحزمة، ولا ينزّلها من الشبكة عند كل شاشة.
