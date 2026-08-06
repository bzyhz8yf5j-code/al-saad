# Al-Saad Backend CI Failure

Commit: ac5851283de8d0799969997b584d631f4f6787a3
Stage: startup
Generated: 2026-08-06T11:50:05Z

## al-saad-typecheck.log
```text

> @al-saad/backend@1.3.0 typecheck
> tsc --noEmit -p tsconfig.build.json

```

## al-saad-seed-typecheck.log
```text

> @al-saad/backend@1.3.0 typecheck:seed
> tsc --noEmit -p tsconfig.seed.json

```

## al-saad-build.log
```text

> @al-saad/backend@1.3.0 build
> nest build

Compiled entry candidates:
dist/src/main.js
```

## al-saad-migration.log
```text
Loaded Prisma config from prisma.config.ts.

Prisma schema loaded from database/prisma.
Datasource "db": PostgreSQL database "al_saad", schema "public" at "localhost:5432"

1 migration found in prisma/migrations

Applying migration `0_db_1_0_baseline`

The following migration(s) have been applied:

migrations/
  └─ 0_db_1_0_baseline/
    └─ migration.sql

All migrations have been successfully applied.
```

## al-saad-seed.log
```text

> @al-saad/backend@1.3.0 prisma:seed
> ts-node --project tsconfig.seed.json prisma/seed.ts

```

## al-saad-backend.log
```text

> @al-saad/backend@1.3.0 start
> node scripts/start-built.mjs

Starting Al-Saad Backend from dist/src/main.js
[32m[Nest] 2937  - [39m08/06/2026, 11:50:03 AM [32m    LOG[39m [38;5;3m[NestFactory] [39m[32mStarting Nest application...[39m
[32m[Nest] 2937  - [39m08/06/2026, 11:50:03 AM [32m    LOG[39m [38;5;3m[InstanceLoader] [39m[32mAppModule dependencies initialized[39m[38;5;3m +0ms[39m
[32m[Nest] 2937  - [39m08/06/2026, 11:50:03 AM [32m    LOG[39m [38;5;3m[InstanceLoader] [39m[32mConfigHostModule dependencies initialized[39m[38;5;3m +0ms[39m
[32m[Nest] 2937  - [39m08/06/2026, 11:50:03 AM [32m    LOG[39m [38;5;3m[InstanceLoader] [39m[32mJwtModule dependencies initialized[39m[38;5;3m +0ms[39m
[32m[Nest] 2937  - [39m08/06/2026, 11:50:03 AM [32m    LOG[39m [38;5;3m[InstanceLoader] [39m[32mConfigModule dependencies initialized[39m[38;5;3m +0ms[39m
[32m[Nest] 2937  - [39m08/06/2026, 11:50:03 AM [32m    LOG[39m [38;5;3m[InstanceLoader] [39m[32mPrismaModule dependencies initialized[39m[38;5;3m +0ms[39m
[32m[Nest] 2937  - [39m08/06/2026, 11:50:03 AM [32m    LOG[39m [38;5;3m[InstanceLoader] [39m[32mMessagingModule dependencies initialized[39m[38;5;3m +0ms[39m
[32m[Nest] 2937  - [39m08/06/2026, 11:50:03 AM [32m    LOG[39m [38;5;3m[InstanceLoader] [39m[32mHealthModule dependencies initialized[39m[38;5;3m +0ms[39m
[32m[Nest] 2937  - [39m08/06/2026, 11:50:03 AM [32m    LOG[39m [38;5;3m[InstanceLoader] [39m[32mAuditModule dependencies initialized[39m[38;5;3m +0ms[39m
[32m[Nest] 2937  - [39m08/06/2026, 11:50:03 AM [32m    LOG[39m [38;5;3m[InstanceLoader] [39m[32mSecurityModule dependencies initialized[39m[38;5;3m +0ms[39m
[32m[Nest] 2937  - [39m08/06/2026, 11:50:03 AM [32m    LOG[39m [38;5;3m[InstanceLoader] [39m[32mSystemModule dependencies initialized[39m[38;5;3m +0ms[39m
[31m[Nest] 2937  - [39m08/06/2026, 11:50:03 AM [31m  ERROR[39m [38;5;3m[ExceptionHandler] [39mUnknownDependenciesException [Error]: Nest can't resolve dependencies of the JwtAuthGuard (?, ConfigService, PrismaService). Please make sure that the argument JwtService at index [0] is available in the TwoFactorModule module.

Potential solutions:
- Is TwoFactorModule a valid NestJS module?
- If JwtService is a provider, is it part of the current TwoFactorModule?
- If JwtService is exported from a separate @Module, is that module imported within TwoFactorModule?
  @Module({
    imports: [ /* the Module containing JwtService */ ]
  })

For more common dependency resolution issues, see: https://docs.nestjs.com/faq/common-errors
    at Injector.lookupComponentInParentModules [90m(/home/runner/work/al-saad/al-saad/backend/[39mnode_modules/[4m@nestjs/core[24m/injector/injector.js:300:19[90m)[39m
    at async resolveParam [90m(/home/runner/work/al-saad/al-saad/backend/[39mnode_modules/[4m@nestjs/core[24m/injector/injector.js:150:38[90m)[39m
    at async Promise.all (index 0)
    at async Injector.resolveConstructorParams [90m(/home/runner/work/al-saad/al-saad/backend/[39mnode_modules/[4m@nestjs/core[24m/injector/injector.js:179:27[90m)[39m
    at async Injector.loadInstance [90m(/home/runner/work/al-saad/al-saad/backend/[39mnode_modules/[4m@nestjs/core[24m/injector/injector.js:77:13[90m)[39m
    at async Injector.loadInjectable [90m(/home/runner/work/al-saad/al-saad/backend/[39mnode_modules/[4m@nestjs/core[24m/injector/injector.js:104:9[90m)[39m
    at async [90m/home/runner/work/al-saad/al-saad/backend/[39mnode_modules/[4m@nestjs/core[24m/injector/instance-loader.js:80:13
    at async Promise.all (index 0)
    at async InstanceLoader.createInstancesOfInjectables [90m(/home/runner/work/al-saad/al-saad/backend/[39mnode_modules/[4m@nestjs/core[24m/injector/instance-loader.js:79:9[90m)[39m
    at async [90m/home/runner/work/al-saad/al-saad/backend/[39mnode_modules/[4m@nestjs/core[24m/injector/instance-loader.js:41:13 {
  type: [32m'JwtAuthGuard'[39m,
  context: {
    index: [33m0[39m,
    dependencies: [
      [36m[class JwtService][39m,
      [36m[class ConfigService][39m,
      [36m[class PrismaService extends t][39m
    ],
    name: [36m[class JwtService][39m
  },
  metadata: {
    id: [32m'a4b38aa6b387dd0fdb89d'[39m
  },
  moduleRef: {
    id: [32m'6f2c279549f27ffe1df97'[39m
  }
}
```
