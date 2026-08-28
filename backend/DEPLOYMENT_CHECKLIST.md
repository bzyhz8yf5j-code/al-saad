# Deployment Checklist

## Local / staging

1. Copy `.env.example` to an untracked environment file or configure the hosting secret store.
2. Set `DEPLOYMENT_ENV=local` or `staging` explicitly.
3. Use unique JWT values and keep all credentials outside Git.
4. Generate Prisma Client, type-check, and build.
5. Apply committed migrations and the documented seed.
6. Verify `/api/v1/health/live`, `/api/v1/health/ready`, and `/api/v1/system/info`.

## Production

1. Set `DEPLOYMENT_ENV=production` and `NODE_ENV=production`.
2. Use a non-loopback PostgreSQL `DATABASE_URL` with provider-managed TLS.
3. Generate independent values for `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `TWO_FACTOR_ENCRYPTION_KEY`, and `NOTIFICATION_WORKER_SECRET`.
4. Set public HTTPS-only `CORS_ORIGINS`.
5. Mount persistent storage and point `LOCAL_STORAGE_PATH` at its absolute path; `/tmp` and relative paths are rejected.
6. Keep `DELIVERY_TEST_MODE=false`.
7. Run `npm run test:production-env` before deployment.
8. Apply migrations with `prisma migrate deploy`; never edit historical migrations on the server.
9. Enable scheduled database backups and complete a restore drill to an isolated database.
10. Verify live/ready/system endpoints through the final HTTPS API origin.
11. Run authenticated smoke coverage before opening the service to the public.

Full release contract: `../deploy/PRODUCTION_READINESS.md`.
