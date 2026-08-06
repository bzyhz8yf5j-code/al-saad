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

function toNumber(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const normalized = value.trim();
  return normalized === '' ? value : Number(normalized);
}

function toBoolean(value: unknown): boolean {
  return value === true || value === 'true';
}

class EnvironmentVariables {
  @IsIn(['development', 'test', 'production'])
  NODE_ENV = 'development';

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

  @IsOptional()
  @IsString()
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

  @IsOptional()
  @IsString()
  @MinLength(32)
  NOTIFICATION_WORKER_SECRET?: string;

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
  return validated;
}
