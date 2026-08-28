type AlSaadDeploymentEnvironment = 'local' | 'staging' | 'production';

const allowedEnvironments = new Set<AlSaadDeploymentEnvironment>([
  'local',
  'staging',
  'production',
]);

function loopbackHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase();
  return (
    normalized === 'localhost' ||
    normalized === '127.0.0.1' ||
    normalized === '::1' ||
    normalized === '[::1]' ||
    normalized.endsWith('.localhost')
  );
}

function placeholderHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase();
  return (
    normalized === 'example.com' ||
    normalized.endsWith('.example.com') ||
    normalized.includes('your_domain') ||
    normalized.includes('your-domain') ||
    normalized.includes('your_')
  );
}

function placeholderSecret(value: string): boolean {
  const normalized = value.toLowerCase();
  return [
    'replace-with',
    'generate_',
    'generate-a-',
    'change-before-production',
    'your_secret',
    'your-secret',
  ].some((marker) => normalized.includes(marker));
}

function required(env: NodeJS.ProcessEnv, key: string): string {
  const value = env[key]?.trim();
  if (!value) throw new Error(`${key} is required for Al-Saad production`);
  return value;
}

function publicHttpsUrl(value: string, label: string): URL {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${label} must be a valid absolute URL`);
  }
  if (
    url.protocol !== 'https:' ||
    loopbackHostname(url.hostname) ||
    placeholderHostname(url.hostname) ||
    url.username ||
    url.password
  ) {
    throw new Error(`${label} must use a public HTTPS URL without credentials`);
  }
  return url;
}

export function validateWebDeploymentEnvironment(
  env: NodeJS.ProcessEnv = process.env,
): AlSaadDeploymentEnvironment {
  const raw = (env.AL_SAAD_DEPLOYMENT_ENV ?? 'local').trim();
  if (!allowedEnvironments.has(raw as AlSaadDeploymentEnvironment)) {
    throw new Error(
      'AL_SAAD_DEPLOYMENT_ENV must be one of: local, staging, production',
    );
  }

  const deployment = raw as AlSaadDeploymentEnvironment;
  if (deployment !== 'production') return deployment;

  const apiValue = required(env, 'AL_SAAD_API_URL');
  const siteValue = required(env, 'NEXT_PUBLIC_SITE_URL');
  const csrfSecret = required(env, 'AL_SAAD_CSRF_SECRET');
  if (csrfSecret.length < 32) {
    throw new Error('AL_SAAD_CSRF_SECRET must contain at least 32 characters');
  }
  if (placeholderSecret(csrfSecret)) {
    throw new Error(
      'AL_SAAD_CSRF_SECRET must not use a documented placeholder value',
    );
  }

  const api = publicHttpsUrl(apiValue, 'AL_SAAD_API_URL');
  if (
    api.search ||
    api.hash ||
    api.pathname.replace(/\/$/, '') !== '/api/v1'
  ) {
    throw new Error('AL_SAAD_API_URL must point to the production /api/v1 endpoint');
  }

  const site = publicHttpsUrl(siteValue, 'NEXT_PUBLIC_SITE_URL');
  const normalizedSite = siteValue.replace(/\/$/, '');
  if (site.origin !== normalizedSite || site.search || site.hash) {
    throw new Error('NEXT_PUBLIC_SITE_URL must be a public HTTPS origin without a path');
  }

  return deployment;
}
