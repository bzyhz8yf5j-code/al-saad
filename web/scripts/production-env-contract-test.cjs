/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require('node:assert/strict');
const {
  validateWebDeploymentEnvironment,
} = require('../.tmp/production-env/deployment-env.js');

const validProduction = {
  AL_SAAD_DEPLOYMENT_ENV: 'production',
  AL_SAAD_API_URL: 'https://api.alsaad.org/api/v1',
  NEXT_PUBLIC_SITE_URL: 'https://app.alsaad.org',
  AL_SAAD_CSRF_SECRET: `csrf-${'a'.repeat(48)}`,
};

function rejected(overrides, expected) {
  assert.throws(
    () => validateWebDeploymentEnvironment({ ...validProduction, ...overrides }),
    (error) => error instanceof Error && error.message.includes(expected),
    `Expected web production validation to reject: ${expected}`,
  );
}

assert.equal(validateWebDeploymentEnvironment(validProduction), 'production');
assert.equal(
  validateWebDeploymentEnvironment({ AL_SAAD_DEPLOYMENT_ENV: 'staging' }),
  'staging',
);
assert.equal(validateWebDeploymentEnvironment({}), 'local');

rejected(
  { AL_SAAD_API_URL: 'http://api.alsaad.org/api/v1' },
  'AL_SAAD_API_URL must use a public HTTPS URL without credentials',
);
rejected(
  { AL_SAAD_API_URL: 'https://localhost:3000/api/v1' },
  'AL_SAAD_API_URL must use a public HTTPS URL without credentials',
);
rejected(
  { AL_SAAD_API_URL: 'https://api.example.com/api/v1' },
  'AL_SAAD_API_URL must use a public HTTPS URL without credentials',
);
rejected(
  { AL_SAAD_API_URL: 'https://api.alsaad.org/v2' },
  'AL_SAAD_API_URL must point to the production /api/v1 endpoint',
);
rejected(
  { AL_SAAD_API_URL: 'https://api.alsaad.org/prefix/api/v1' },
  'AL_SAAD_API_URL must point to the production /api/v1 endpoint',
);
rejected(
  { NEXT_PUBLIC_SITE_URL: 'http://app.alsaad.org' },
  'NEXT_PUBLIC_SITE_URL must use a public HTTPS URL without credentials',
);
rejected(
  { NEXT_PUBLIC_SITE_URL: 'https://app.example.com' },
  'NEXT_PUBLIC_SITE_URL must use a public HTTPS URL without credentials',
);
rejected(
  { NEXT_PUBLIC_SITE_URL: 'https://app.alsaad.org/member' },
  'NEXT_PUBLIC_SITE_URL must be a public HTTPS origin without a path',
);
rejected(
  { AL_SAAD_CSRF_SECRET: 'short' },
  'AL_SAAD_CSRF_SECRET must contain at least 32 characters',
);
rejected(
  {
    AL_SAAD_CSRF_SECRET:
      'GENERATE_A_RANDOM_VALUE_AT_LEAST_32_CHARACTERS',
  },
  'AL_SAAD_CSRF_SECRET must not use a documented placeholder value',
);
rejected(
  { AL_SAAD_DEPLOYMENT_ENV: 'preview' },
  'AL_SAAD_DEPLOYMENT_ENV must be one of',
);

console.log('Al-Saad web production environment contract passed.');
