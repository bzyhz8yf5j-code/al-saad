# Al-Saad security and release audit — 2026-11-18

Status: REVIEW ONLY — no production changes authorized by this document.

## Verified observations
- Supabase project `al-saad-production` returned `ACTIVE_HEALTHY` during inspection.
- 72 tables in the `public` schema were reported with RLS disabled by the table inventory.
- Direct read privilege checks using `has_table_privilege` returned `false` for both `anon` and `authenticated` on `users`, `direct_messages`, `user_sessions`, and `security_tokens`.
- The absence of direct table privileges on those four tables means the blanket claim that an anon key can read their rows is **not established**. RLS being disabled remains a defense-in-depth concern. Audit all tables, schema grants, views, functions, and exposed API routes before changing permissions.
- Render production web and API deploy automatically from `main` when checks pass; staging services also track `main`. Keep all investigation and proposed changes off `main`.
- The production API pre-deploy command runs `prisma migrate deploy` followed by `prisma:seed`. Review data-safety and seed idempotence before the next production deploy.
- The last web production deployment used `8049b58e`; `main` was one documentation-only commit ahead (`1894ff31`) at audit time.
- Production API and staging API are on older commits than production web. Verify compatibility before release.

## Next checks (read-only first)
1. Inventory table and sequence privileges for `anon`, `authenticated`, `PUBLIC`, and API roles; review exposed views and SECURITY DEFINER functions.
2. Verify `/api/v1/health/ready` and relevant authenticated endpoints with non-destructive smoke tests; never use real user credentials or dump PII.
3. Review registration, refresh-token rotation, admin authorization, messaging ownership and council access controls against existing smoke tests.
4. Inspect Render errors and failures; distinguish successful deploys from functional health.
5. Confirm staging uses isolated credentials/database and cannot write production data.
6. Verify backup and restore to a separate disposable database before any migration.
7. Run local/backend/web/iOS tests in a consolidated batch, then submit one reviewed PR. Avoid rerunning CI per small change.

## Safety gates
- No broad `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` on production without policies, application-impact assessment, and rollback plan.
- No `main` pushes, production deploys, database migrations, secrets, or new paid services during audit.
- Never claim 100% correctness without passing functional, security, deployment and restore verification.
- Preserve approved V3 navy/gold branding and the simplified Al-Saad 1.0 navigation.
