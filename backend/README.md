# Al-Saad Backend v0.2

## Included
- NestJS API foundation
- PostgreSQL through Prisma 7 driver adapter
- Register, login, refresh, logout, current-user endpoints
- Password hashing and hashed session tokens
- Environment validation
- Database health endpoint

## Commands
```bash
cp .env.example .env
npm install
npm run prisma:generate
npm run build
npm run start:dev
```

API prefix: `/api/v1`
