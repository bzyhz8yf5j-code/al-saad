# مراجعة دفعة الاستمرارية قبل الإطلاق — 2026-09-01

## الهدف

إغلاق فجوة تجربة الاستخدام عند بطء الشبكة أو انقطاعها أو وقوع خطأ عرض مؤقت، من دون إضافة ميزات منتج جديدة ومن دون تغيير عقود Backend أو قاعدة البيانات.

هذه الدفعة لا تدّعي تشغيل التطبيق كاملاً دون إنترنت؛ الهدف هو أن يفهم العضو حالة الاتصال، وأن يحصل على مسار استعادة واضح وآمن بدل شاشة فارغة أو إعادة تحميل عشوائية.

## Web

- شريط اتصال عالمي يظهر فقط عند `navigator.onLine === false`.
- استخدام `useSyncExternalStore` لمراقبة online/offline بدون دورة state/effect إضافية.
- Error Boundary عام ومسار Global Error ومسار خاص بمساحات العضو.
- شاشة 404 عربية متناسقة مع هوية السعد.
- Loading Shell موحد للصفحات العامة ولمساحات العضو.
- رسائل الاستعادة تؤكد أن الخطأ المؤقت لا يتطلب إعادة إدخال كلمة المرور أو البيانات الحساسة.
- مسار العضو يعيد إلى `/dashboard` عند الحاجة بدل إخراجه من التجربة كلها.
- Light/Dark، موبايل أولاً، و`prefers-reduced-motion` محفوظة.

## Native iPhone

- `NWPathMonitor` داخل `ConnectivityStore` لمراقبة حالة المسار محلياً على الجهاز.
- تمييز ثلاث حالات فقط: انقطاع الاتصال، Low Data Mode (`isConstrained`)، وشبكة مكلفة (`isExpensive`).
- `ConnectivityBanner` يعرض حالة الشبكة ضمن الهوية الزمردية/الذهبية ولا يوقف التنقل المحلي.
- يبدأ monitor مرة واحدة من `AlSaadApp` ويُحقن كـEnvironmentObject.
- لا إرسال لحالة الشبكة إلى الخادم ولا تخزين لسجل اتصال المستخدم.

## حدود الأمان والسلوك

- لا DB migration.
- لا Backend API contract change.
- لا تعديل على Keychain أو access/refresh token lifecycle.
- لا analytics أو device tracking أو location tracking.
- إشارة online/NWPath هي إشارة مسار فقط وليست فحصاً لصحة Render أو Supabase.
- لا queue ولا replay تلقائي لعمليات الكتابة عند رجوع الاتصال؛ هذا مقصود لتجنب تكرار نشر/إرسال/حذف الطلبات.
- شاشات الخطأ لا تطلب كلمة مرور أو OTP أو أي سر لمعالجة العطل.
- لا تغيير على الشعار المعتمد أو النص القرآني أو عقود الخصوصية والحظر.

## بوابات الجودة والكلفة

- تم توسيع Web release-readiness gate الحالي للتحقق من connectivity/error/loading/not-found contracts.
- تم توسيع iOS foundation gate الحالي للتحقق من `NWPathMonitor` وحقن `ConnectivityStore` وظهور `ConnectivityBanner`.
- لا Workflow جديد لهذه الدفعة.
- لا Re-run يدوي مخطط؛ أي فشل يقرأ من الـjob/log ويُصلح من المصدر.

## قرار 1.0

هذه دفعة صقل واستمرارية فقط. قرار الإصدار يبقى `PENDING` إلى أن تُغلق الحواجز التشغيلية المستقلة: Production backup/restore الحقيقي، نطاق Web/iPhone، Apple signing/TestFlight عند انطباقه، قرار APNs، قرار SMS OTP، وFinal Production review.
