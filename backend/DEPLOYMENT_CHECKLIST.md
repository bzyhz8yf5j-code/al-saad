# Deployment Checklist

1. Copy `.env.example` to `.env`.
2. Replace both JWT secrets with strong unique values.
3. Set the production PostgreSQL `DATABASE_URL`.
4. Set approved `CORS_ORIGINS`.
5. Generate Prisma Client.
6. Run the backend build.
7. Verify `/api/v1/health/live`.
8. Verify `/api/v1/health/ready`.
9. Verify `/api/v1/system/info`.
10. Keep uploaded media outside the Git repository in production.
