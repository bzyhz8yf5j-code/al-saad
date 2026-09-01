# Production Recovery + Final Review Mega Batch — 2026-09-02

## الهدف

إغلاق أكبر قدر ممكن من الحواجز البرمجية المتبقية قبل قرار 1.0 من دون ادعاء تنفيذ إجراءات تحتاج credentials/مزود خارجي.

## ما أضيف

- Recovery drill fail-closed يعتمد `pg_dump`/`pg_restore` إلى قاعدة معزولة فقط.
- target validator يمنع نفس source/target ويطلب confirmation صريحاً.
- aggregate-only Production baseline بلا PII.
- restored DB assertions للجداول وPrisma ومرجع القرآن 114/6236.
- exact aggregate parity comparison للنسخة المأخوذة في نفس drill.
- non-sensitive evidence renderer مع SHA-256 وحجم النسخة والعدادات فقط.
- `.gitignore` يمنع backup/recovery artifacts من الدخول للمستودع.
- Final Production review GET-only للcanonical/About/Privacy/noindex/robots/sitemap/manifest/logo/security headers.
- workflow الحالي `Production Live Smoke` بقي manual-only ويشغل المراجعة النهائية بعد smoke، بدون Workflow آلي جديد.
- Release operational gate توسع ليفرض هذه الحدود برمجياً من دون تنفيذ restore في CI.

## ما لم يُغلق عمداً

- لم يُنفذ restore على Supabase Production أو أي قاعدة حقيقية من داخل هذا PR.
- لم تُنشأ قاعدة drill مدفوعة ولم تُدخل credentials إلى GitHub.
- Production backup/restore drill يبقى PENDING حتى تشغيل حقيقي معزول ومرجع provider/retention.
- Apple signing/TestFlight وقرارات APNs/SMS تبقى خارجية حسب نطاق الإطلاق.
- Status 1.0 يبقى PENDING حتى قرار موثق منفصل.

## الكلفة

لم تتم إضافة Workflow تلقائي جديد. الفحص الحي بقي workflow_dispatch فقط، بينما CI الحالي يتحقق من العقود statically.
