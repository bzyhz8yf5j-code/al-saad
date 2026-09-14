import { plainToInstance, Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';
import { isAbsolute } from 'node:path';

function toNumber(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const normalized = value.trim();
  return normalized === '' ? value : Number(normalized);
}

function toBoolean(value: unknown): boolean {
  return value === true || value === 'true';
}

function optionalString(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const normalized = value.trim();
  return normalized === '' ? undefined : normalized;
}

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
    normalized.includes('your_') ||
    normalized.includes('db_host')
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

function validPublicUrl(
  value: string,
  protocols: string[],
): boolean {
  try {
    const url = new URL(value);
    return (
      protocols.includes(url.protocol) &&
      !url.username &&
      !url.password &&
      !loopbackHostname(url.hostname) &&
      !placeholderHostname(url.hostname)
    );
  } catch {
    return false;
  }
}

class EnvironmentVariables {
  @IsIn(['development', 'test', 'production'])
  NODE_ENV = 'development';

  @IsIn(['local', 'staging', 'production'])
  DEPLOYMENT_ENV = 'local';

  @Transform(({ value }) => toNumber(value))
  @IsInt()
  @Min(1)
  PORT = 3000;

  @IsString()
  @MinLength(1)
  DATABASE_URL!: string;

  @IsString()
  @MinLength(32)
  JWT_ACCESS_SECRET!: string;

  @IsString()
  @MinLength(32)
  JWT_REFRESH_SECRET!: string;

  @IsOptional()
  @IsString()
  JWT_ACCESS_TTL = '15m';

  @Transform(({ value }) => toNumber(value))
  @IsInt()
  @Min(1)
  JWT_REFRESH_TTL_DAYS = 30;

  @Transform(({ value }) => optionalString(value))
  @IsOptional()
  @IsString()
  @MinLength(32)
  TWO_FACTOR_ENCRYPTION_KEY?: string;

  @IsOptional()
  @IsString()
  CORS_ORIGINS = '';

  @IsOptional()
  @IsString()
  LOCAL_STORAGE_PATH = 'storage';

  @Transform(({ value }) => toBoolean(value))
  @IsBoolean()
  DELIVERY_TEST_MODE = false;

  @Transform(({ value }) => optionalString(value))
  @IsOptional()
  @IsString()
  @MinLength(32)
  NOTIFICATION_WORKER_SECRET?: string;

  @IsIn(['mesh', 'sfu'])
  MAJALIS_MEDIA_TRANSPORT = 'mesh';

  @IsIn(['livekit'])
  MAJALIS_SFU_PROVIDER = 'livekit';

  @Transform(({ value }) => optionalString(value))
  @IsOptional()
  @IsString()
  MAJALIS_SFU_URL?: string;

  @Transform(({ value }) => optionalString(value))
  @IsOptional()
  @IsString()
  MAJALIS_SFU_API_URL?: string;

  @Transform(({ value }) => optionalString(value))
  @IsOptional()
  @IsString()
  @MinLength(8)
  MAJALIS_SFU_API_KEY?: string;

  @Transform(({ value }) => optionalString(value))
  @IsOptional()
  @IsString()
  @MinLength(16)
  MAJALIS_SFU_API_SECRET?: string;

  @IsOptional()
  @IsString()
  SMTP_HOST?: string;

  @Transform(({ value }) => toNumber(value))
  @IsInt()
  @Min(1)
  SMTP_PORT = 587;

  @Transform(({ value }) => toBoolean(value))
  @IsBoolean()
  SMTP_SECURE = false;

  @IsOptional()
  @IsString()
  SMTP_USER?: string;

  @IsOptional()
  @IsString()
  SMTP_PASSWORD?: string;

  @IsOptional()
  @IsString()
  SMTP_FROM?: string;

  @IsOptional()
  @IsString()
  SMS_WEBHOOK_URL?: string;

  @IsOptional()
  @IsString()
  SMS_WEBHOOK_TOKEN?: string;

  @IsOptional()
  @IsString()
  PUSH_WEBHOOK_URL?: string;

  @IsOptional()
  @IsString()
  PUSH_WEBHOOK_TOKEN?: string;
}

function majalisMediaErrors(config: EnvironmentVariables): string[] {
  if (config.MAJALIS_MEDIA_TRANSPORT !== 'sfu') return [];

  const errors: string[] = [];
  if (!config.MAJALIS_SFU_URL) {
    errors.push('MAJALIS_SFU_URL is required when MAJALIS_MEDIA_TRANSPORT=sfu');
  } else if (!validPublicUrl(config.MAJALIS_SFU_URL, ['wss:'])) {
    errors.push('MAJALIS_SFU_URL must be a public WSS endpoint');
  }

  if (
    config.MAJALIS_SFU_API_URL &&
    !validPublicUrl(config.MAJALIS_SFU_API_URL, ['https:'])
  ) {
    errors.push('MAJALIS_SFU_API_URL must be a public HTTPS endpoint');
  }

  if (!config.MAJALIS_SFU_API_KEY) {
    errors.push('MAJALIS_SFU_API_KEY is required when MAJALIS_MEDIA_TRANSPORT=sfu');
  }
  if (!config.MAJALIS_SFU_API_SECRET) {
    errors.push('MAJALIS_SFU_API_SECRET is required when MAJALIS_MEDIA_TRANSPORT=sfu');
  }
  if (
    config.MAJALIS_SFU_API_KEY &&
    placeholderSecret(config.MAJALIS_SFU_API_KEY)
  ) {
    errors.push('MAJALIS_SFU_API_KEY must not use a placeholder value');
  }
  if (
    config.MAJALIS_SFU_API_SECRET &&
    placeholderSecret(config.MAJALIS_SFU_API_SECRET)
  ) {
    errors.push('MAJALIS_SFU_API_SECRET must not use a placeholder value');
  }

  return errors;
}

function productionErrors(config: EnvironmentVariables): string[] {
  if (config.DEPLOYMENT_ENV !== 'production') return [];

  const errors: string[] = [];
  if (config.NODE_ENV !== 'production') {
    errors.push('NODE_ENV must be production when DEPLOYMENT_ENV=production');
  }
  if (config.DELIVERY_TEST_MODE) {
    errors.push('DELIVERY_TEST_MODE must be false in production');
  }

  if (!config.TWO_FACTOR_ENCRYPTION_KEY) {
    errors.push('TWO_FACTOR_ENCRYPTION_KEY is required in production');
  }
  if (!config.NOTIFICATION_WORKER_SECRET) {
    errors.push('NOTIFICATION_WORKER_SECRET is required in production');
  }

  const secrets = [
    ['JWT_ACCESS_SECRET', config.JWT_ACCESS_SECRET],
    ['JWT_REFRESH_SECRET', config.JWT_REFRESH_SECRET],
    ['TWO_FACTOR_ENCRYPTION_KEY', config.TWO_FACTOR_ENCRYPTION_KEY],
    ['NOTIFICATION_WORKER_SECRET', config.NOTIFICATION_WORKER_SECRET],
    ['MAJALIS_SFU_API_SECRET', config.MAJALIS_SFU_API_SECRET],
  ] as const;
  for (const [name, value] of secrets) {
    if (value && placeholderSecret(value)) {
      errors.push(`${name} must not use a documented placeholder value`);
    }
  }
  for (let left = 0; left < secrets.length; left += 1) {
    const [leftName, leftValue] = secrets[left];
    if (!leftValue) continue;
    for (let right = left + 1; right < secrets.length; right += 1) {
      const [rightName, rightValue] = secrets[right];
      if (rightValue && leftValue === rightValue) {
        errors.push(`${leftName} and ${rightName} must use different values`);
      }
    }
  }

  const origins = config.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  if (origins.length === 0) {
    errors.push('CORS_ORIGINS must contain at least one HTTPS origin in production');
  }
  for (const origin of origins) {
    try {
      const url = new URL(origin);
      const normalized = origin.replace(/\/$/, '');
      if (
        url.protocol !== 'https:' ||
        url.origin !== normalized ||
        url.username ||
        url.password ||
        loopbackHostname(url.hostname) ||
        placeholderHostname(url.hostname)
      ) {
        errors.push(`CORS origin must be a public HTTPS origin without a path: ${origin}`);
      }
    } catch {
      errors.push(`Invalid CORS origin: ${origin}`);
    }
  }

  try {
    const database = new URL(config.DATABASE_URL);
    if (!['postgres:', 'postgresql:'].includes(database.protocol)) {
      errors.push('DATABASE_URL must use PostgreSQL in production');
    }
    if (loopbackHostname(database.hostname)) {
      errors.push('DATABASE_URL must not point to a loopback host in production');
    }
    if (placeholderHostname(database.hostname)) {
      errors.push('DATABASE_URL must not use a documented placeholder host in production');
    }
  } catch {
    errors.push('DATABASE_URL must be a valid PostgreSQL URL in production');
  }

  const storagePath = config.LOCAL_STORAGE_PATH.trim();
  if (
    !isAbsolute(storagePath) ||
    storagePath === '/tmp' ||
    storagePath.startsWith('/tmp/') ||
    storagePath === '/var/tmp' ||
    storagePath.startsWith('/var/tmp/')
  ) {
    errors.push(
      'LOCAL_STORAGE_PATH must be an absolute persistent-disk path outside temporary directories in production',
    );
  }

  return errors;
}

export function validateEnvironment(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const validated = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(validated, { skipMissingProperties: false });
  if (errors.length > 0) {
    throw new Error(errors.toString());
  }

  const validationErrors = [
    ...majalisMediaErrors(validated),
    ...productionErrors(validated),
  ];
  if (validationErrors.length > 0) {
    throw new Error(
      `Invalid Al-Saad environment:\n- ${validationErrors.join('\n- ')}`,
    );
  }

  return validated;
}
