# تشغيل السعد — Production على Render

هذا الفرع مخصص فقط لإنشاء Production Blueprint ولا يغيّر `main/render.yaml` الخاص بالـStaging.

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/bzyhz8yf5j-code/al-saad/tree/production-deploy)

## قبل الضغط النهائي

- Render يجب أن يكون لديه وصول GitHub إلى المستودع الخاص `bzyhz8yf5j-code/al-saad`.
- أدخل `DATABASE_URL` الخاصة بقاعدة Supabase Production فقط في حقل Render الذي يظهر لقيمة `sync: false`.
- لا تحفظ connection string في GitHub أو Issues.
- راجع تكلفة الخدمتين والقرص الدائم داخل Render قبل `Deploy Blueprint`.

## بعد النشر

- تحقق من API `/api/v1/health/ready`.
- افتح Web production.
- شغّل `Production Live Smoke` بالعناوين العامة.
- لا تعلن 1.0 قبل نجاح بقية Release blockers.
