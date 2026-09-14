# Al-Saad Production RC verification — 2026-09-14

> Release status: **RC VERIFIED / 1.0 APPROVAL STILL PENDING**

هذا السجل يجمع أدلة غير سرية لمرشح Production الحالي. لا يحوّل قرار `release/1.0-launch-decision.md` إلى APPROVED تلقائياً، ولا يسمح بإنشاء `v1.0.0` قبل إغلاق البنود الخارجية المتبقية.

## Candidate

- Candidate commit قبل دفعة بوابة RC: `91ad37fc5010ef016074e9e4226e16d8a1e5f3c7`.
- PR #102: dependency runtime hardening merged إلى `main`.
- Web وBackend runtime dependency audits نجحا بعد فصل runtime dependencies عن dev/build tooling.

## GitHub protected candidate checks

على candidate commit اكتملت بوابات المصدر/البيانات بنجاح، وتشمل:

- Release 1.0 Readiness.
- Production Configuration Check.
- Web Application Check.
- Prisma and Backend Check مع smoke tests للمسارات الحرجة.
- Post-Merge Staging Smoke للمستخدم/القرآن/المجتمع/الدعم/السلامة.
- DB-1.0 Baseline and Recovery، بما في ذلك seed idempotency وbackup/restore على قاعدة CI معزولة.

ملاحظة RC: تم اكتشاف أن Dependency Security Audit كان مربوطاً بفرع hardening المؤقت بعد merge. دفعة RC الحالية تغيّره ليعمل على كل push إلى `main` ويضيف `workflow_dispatch`، مع بقاء فحص PR عند تغيّر ملفات الاعتماديات/البوابة نفسها.

## Render Production

### Web

- Service: `al-saad-web-production`.
- Candidate deploy: `dep-dajbul0jo6nc73c8fqr0`.
- Commit: `91ad37fc5010ef016074e9e4226e16d8a1e5f3c7`.
- Status: `live`.
- Build verified Next.js `16.3.5`.
- Runtime reported Ready and Render marked the service live.

### API

- Service: `al-saad-api-production`.
- Candidate deploy: `dep-dajbul0jo6nc73c8fqcg`.
- Commit: `91ad37fc5010ef016074e9e4226e16d8a1e5f3c7`.
- Status: `live`.
- Production environment contract passed during build.
- Build completed successfully.
- Pre-deploy found 28 committed migrations and reported no pending migrations.
- Seed completed and verified Quran reference SHA-256/coordinates.
- Nest application started successfully and Render marked the service live.

### Runtime observation after deploy

- No application `error` or `warn` logs were returned in the reviewed post-deploy window.
- API and Web each remained at one running instance throughout the reviewed metrics window.
- A single API HTTP 502 sample appeared in the deployment cutover interval around 15:25 UTC; the returned series showed no continuing 5xx sequence after the cutover. This is recorded rather than hidden.
- Web metrics showed successful 200 traffic plus expected redirects/404 probes; no continuing Web 5xx sequence was observed in the reviewed metrics output.

## Supabase Production

Project: `al-saad-production` (`yaphnkknbbilppiwvfju`).

- Security Advisor: zero lints in the 2026-09-14 review.
- Performance Advisor: no unindexed-foreign-key finding; remaining findings are `unused_index` INFO only on a low-traffic database.
- Do not delete indexes solely because they are currently reported unused; evaluate after meaningful production traffic.
- Supabase unused-index reference: https://supabase.com/docs/guides/database/database-linter?lint=0005_unused_index

## Still required before APPROVED / v1.0.0

1. Fresh manual `Production Live Smoke` / Final Production Review against the final deployed commit. The workflow exists and is read-only, but this RC record must not claim a fresh run unless the workflow is actually dispatched and succeeds.
2. Real production backup/restore drill to an isolated target plus a non-secret provider retention/restore reference. The CI restore drill is complete but does not replace this external operation.
3. Final launch scope decision: Web only or Web + iPhone.
4. If iPhone is in launch scope: Apple Team ID/signing, Release archive, TestFlight upload and device smoke.
5. Keep Remote APNs and SMS OTP `DEFERRED` for this 1.0 candidate unless a new tested release decision explicitly changes scope.
6. Only after all in-scope evidence is complete: bump applicable version(s) to `1.0.0`, mark launch decision APPROVED, merge, then create `v1.0.0` from the protected green commit.
