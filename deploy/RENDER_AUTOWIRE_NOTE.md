# Render production autowiring

The production Blueprint derives public Web/API URLs from Render-provided `RENDER_EXTERNAL_HOSTNAME` values during build and start. This keeps the Blueprint fail-closed while reducing initial manual input to the external Supabase `DATABASE_URL` secret.
