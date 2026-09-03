-- Allow the private support channel to reuse the reviewed SaadSeed workflow
-- without weakening the existing category constraint. Support records remain
-- excluded from public seed listings and have independent endpoints/rate limits.

ALTER TABLE "saad_seeds"
  DROP CONSTRAINT IF EXISTS "saad_seeds_category_check";

ALTER TABLE "saad_seeds"
  ADD CONSTRAINT "saad_seeds_category_check"
  CHECK (
    "category" IN (
      'GENERAL',
      'QURAN',
      'COMMUNITY',
      'FAMILY',
      'OTHER',
      'SUPPORT_ACCOUNT',
      'SUPPORT_MESSAGING',
      'SUPPORT_PRIVACY',
      'SUPPORT_LOCATION',
      'SUPPORT_PERFORMANCE',
      'SUPPORT_CONTENT',
      'SUPPORT_OTHER'
    )
  );
