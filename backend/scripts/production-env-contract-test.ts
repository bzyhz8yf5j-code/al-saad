import 'reflect-metadata';
import assert from 'node:assert/strict';
import { validateEnvironment } from '../src/common/env.validation';

type Environment = Record<string, unknown>;

const validProduction: Environment = {
  NODE_ENV: 'production',
  DEPLOYMENT_ENV: 'production',
  PORT: '3000',
  DATABASE_URL:
    'postgresql://al_saad:strong-password@db.alsaad.org:5432/al_saad?sslmode=require',
  JWT_ACCESS_SECRET: `access-${'a'.repeat(48)}`,
  JWT_REFRESH_SECRET: `refresh-${'b'.repeat(48)}`,
  JWT_ACCESS_TTL: '15m',
  JWT_REFRESH_TTL_DAYS: '30',
  TWO_FACTOR_ENCRYPTION_KEY: `two-factor-${'c'.repeat(48)}`,
  CORS_ORIGINS: 'https://app.alsaad.org,https://www.alsaad.org',
  LOCAL_STORAGE_PATH: '/var/lib/al-saad/storage',
  DELIVERY_TEST_MODE: 'false',
  NOTIFICATION_WORKER_SECRET: `worker-${'d'.repeat(48)}`,
};

const validSfuProduction: Environment = {
  ...validProduction,
  MAJALIS_MEDIA_TRANSPORT: 'sfu',
  MAJALIS_SFU_PROVIDER: 'livekit',
  MAJALIS_SFU_URL: 'wss://alsaad-voice.livekit.cloud',
  MAJALIS_SFU_API_URL: 'https://alsaad-voice.livekit.cloud',
  MAJALIS_SFU_API_KEY: 'alsaad-key-12345',
  MAJALIS_SFU_API_SECRET: `livekit-${'g'.repeat(40)}`,
};

function expectRejected(overrides: Environment, message: string): void {
  assert.throws(
    () => validateEnvironment({ ...validProduction, ...overrides }),
    (error: unknown) =>
      error instanceof Error && error.message.includes(message),
    `Expected production validation to reject: ${message}`,
  );
}

const accepted = validateEnvironment(validProduction);
assert.equal(accepted.DEPLOYMENT_ENV, 'production');
assert.equal(accepted.NODE_ENV, 'production');
assert.equal(accepted.DELIVERY_TEST_MODE, false);
assert.equal(accepted.MAJALIS_MEDIA_TRANSPORT, 'mesh');
assert.equal(accepted.MAJALIS_SFU_PROVIDER, 'livekit');

const acceptedSfu = validateEnvironment(validSfuProduction);
assert.equal(acceptedSfu.MAJALIS_MEDIA_TRANSPORT, 'sfu');
assert.equal(acceptedSfu.MAJALIS_SFU_PROVIDER, 'livekit');
assert.equal(
  acceptedSfu.MAJALIS_SFU_URL,
  'wss://alsaad-voice.livekit.cloud',
);

const staging = validateEnvironment({
  NODE_ENV: 'test',
  DEPLOYMENT_ENV: 'staging',
  PORT: '3000',
  DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/al_saad',
  JWT_ACCESS_SECRET: `staging-access-${'e'.repeat(40)}`,
  JWT_REFRESH_SECRET: `staging-refresh-${'f'.repeat(40)}`,
  TWO_FACTOR_ENCRYPTION_KEY: '',
  CORS_ORIGINS: 'http://localhost:3000',
  LOCAL_STORAGE_PATH: '/tmp/al-saad-staging',
  DELIVERY_TEST_MODE: 'true',
  NOTIFICATION_WORKER_SECRET: '',
});
assert.equal(staging.TWO_FACTOR_ENCRYPTION_KEY, undefined);
assert.equal(staging.NOTIFICATION_WORKER_SECRET, undefined);
assert.equal(staging.MAJALIS_MEDIA_TRANSPORT, 'mesh');

expectRejected(
  { NODE_ENV: 'test' },
  'NODE_ENV must be production when DEPLOYMENT_ENV=production',
);
expectRejected(
  { DELIVERY_TEST_MODE: 'true' },
  'DELIVERY_TEST_MODE must be false in production',
);
expectRejected(
  { TWO_FACTOR_ENCRYPTION_KEY: undefined },
  'TWO_FACTOR_ENCRYPTION_KEY is required in production',
);
expectRejected(
  { NOTIFICATION_WORKER_SECRET: undefined },
  'NOTIFICATION_WORKER_SECRET is required in production',
);
expectRejected(
  { JWT_ACCESS_SECRET: 'GENERATE_A_UNIQUE_RANDOM_VALUE_AT_LEAST_32_CHARACTERS' },
  'JWT_ACCESS_SECRET must not use a documented placeholder value',
);
expectRejected(
  { CORS_ORIGINS: 'http://app.alsaad.org' },
  'CORS origin must be a public HTTPS origin without a path',
);
expectRejected(
  { CORS_ORIGINS: 'https://app.alsaad.org/member' },
  'CORS origin must be a public HTTPS origin without a path',
);
expectRejected(
  { CORS_ORIGINS: 'https://localhost:3001' },
  'CORS origin must be a public HTTPS origin without a path',
);
expectRejected(
  { CORS_ORIGINS: 'https://app.example.com' },
  'CORS origin must be a public HTTPS origin without a path',
);
expectRejected(
  { DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/al_saad' },
  'DATABASE_URL must not point to a loopback host in production',
);
expectRejected(
  { DATABASE_URL: 'postgresql://USER:PASSWORD@DB_HOST:5432/al_saad' },
  'DATABASE_URL must not use a documented placeholder host in production',
);
expectRejected(
  { LOCAL_STORAGE_PATH: '/tmp/al-saad-storage' },
  'LOCAL_STORAGE_PATH must be an absolute persistent-disk path',
);
expectRejected(
  { LOCAL_STORAGE_PATH: 'storage' },
  'LOCAL_STORAGE_PATH must be an absolute persistent-disk path',
);
expectRejected(
  { JWT_REFRESH_SECRET: validProduction.JWT_ACCESS_SECRET },
  'JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must use different values',
);
expectRejected(
  { TWO_FACTOR_ENCRYPTION_KEY: validProduction.JWT_REFRESH_SECRET },
  'JWT_REFRESH_SECRET and TWO_FACTOR_ENCRYPTION_KEY must use different values',
);

expectRejected(
  { MAJALIS_MEDIA_TRANSPORT: 'sfu' },
  'MAJALIS_SFU_URL is required when MAJALIS_MEDIA_TRANSPORT=sfu',
);
expectRejected(
  {
    ...validSfuProduction,
    MAJALIS_SFU_URL: 'ws://localhost:7880',
  },
  'MAJALIS_SFU_URL must be a public WSS endpoint',
);
expectRejected(
  {
    ...validSfuProduction,
    MAJALIS_SFU_API_URL: 'http://localhost:7880',
  },
  'MAJALIS_SFU_API_URL must be a public HTTPS endpoint',
);
expectRejected(
  {
    ...validSfuProduction,
    MAJALIS_SFU_API_SECRET: undefined,
  },
  'MAJALIS_SFU_API_SECRET is required when MAJALIS_MEDIA_TRANSPORT=sfu',
);
expectRejected(
  {
    ...validSfuProduction,
    MAJALIS_SFU_API_SECRET: 'replace-with-livekit-secret',
  },
  'MAJALIS_SFU_API_SECRET must not use a placeholder value',
);

console.log('Al-Saad production environment contract passed.');
