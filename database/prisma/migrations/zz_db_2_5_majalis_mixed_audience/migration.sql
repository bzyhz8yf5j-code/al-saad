-- DB-2.5 — allow mixed Quran councils.
ALTER TYPE "MemberGroupAudience" ADD VALUE IF NOT EXISTS 'MIXED';
