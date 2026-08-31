-- Harden trigger functions flagged by Supabase's function_search_path_mutable advisor.
-- Keep pg_catalog first for built-ins, then the application-owned public schema.

ALTER FUNCTION public.prevent_uncontrolled_quran_reference_mutation()
  SET search_path = pg_catalog, public;

ALTER FUNCTION public.set_abuse_report_subject_user()
  SET search_path = pg_catalog, public;
