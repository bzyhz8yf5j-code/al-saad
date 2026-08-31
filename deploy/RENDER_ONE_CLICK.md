# Al-Saad Production — One-click Render handoff

هدف هذا الملف تقليل خطوات إنشاء بيئة Production على Render إلى أقل حد ممكن مع إبقاء الأسرار خارج Git.

## المسار

- `main` يبقى مصدر كود الخدمات.
- `render-production.yaml` يبقى عقد Production داخل `main`.
- عند تجهيز فرع النشر المخصص، يُنسخ هذا العقد إلى `render.yaml` في فرع `production-deploy` فقط حتى يمكن استخدام Render Deploy/Blueprint flow بدون المساس بـ`render.yaml` الخاص بالـStaging على `main`.

## ما يطلبه Render عند الإنشاء

بعد auto-wiring لعناوين الخدمات عبر `RENDER_EXTERNAL_HOSTNAME`، القيمة اليدوية الوحيدة المقصودة في Blueprint هي `DATABASE_URL` الخاصة بـSupabase Production.

لا تُكتب هذه القيمة في issue أو README أو commit. تُدخل فقط في شاشة Render التي تظهر لقيم `sync: false`.

## بعد Provisioning

1. راقب API pre-deploy حتى ينجح `prisma migrate deploy` ثم seed.
2. تحقق من `/api/v1/health/ready`.
3. افتح Web وتأكد من الاتصال بالـAPI.
4. شغّل `Production Live Smoke` بالعناوين العامة الحقيقية.
5. لا تعلن 1.0 قبل إغلاق بقية حواجز release، خصوصًا حماية `main` وقرار iPhone signing إذا كان ضمن الإطلاق المتزامن.
