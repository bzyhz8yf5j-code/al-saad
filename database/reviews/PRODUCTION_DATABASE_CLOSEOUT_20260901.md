# Production database closeout — 2026-09-01

## Verified state

- Supabase project: `al-saad-production`.
- Project state was `ACTIVE_HEALTHY` during this review.
- Supabase Security Advisor returned **zero security lints**.
- No existing indexes were removed during this closeout. `unused_index` notices are intentionally left untouched because a new product does not yet have representative workload statistics.

## Performance findings addressed

Supabase Performance Advisor reported six foreign keys without a covering index. This batch adds additive indexes for:

1. `abuse_reports.overturned_by_id`.
2. `family_invitations.inviter_id`.
3. `family_wirds.creator_id`.
4. `quran_daily_wird.khatmah_id`.
5. `quran_translation_entries.(surah_number, ayah_number)`.
6. `saad_seeds.reviewed_by_id`.

The Prisma models and committed migration use stable explicit index names. No relation, delete behavior, uniqueness rule, or application API behavior changes.

## Verification

- CI applies the committed migration on a clean database.
- `database/sql/production_fk_covering_index_checks.sql` asserts all six indexes after migration and again after CI backup/restore.
- `deploy/verify-production-covering-indexes.sql` is a read-only Production verification query and must return six rows after the Production deployment applies the migration.

## Deliberate non-changes

- No index was dropped solely because the linter currently reports it as unused.
- No Production data was modified during advisor inspection.
- This performance closeout does not replace the separate Production backup/restore drill required by the 1.0 launch decision.
