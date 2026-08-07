import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

export const CSRF_COOKIE = 'al_saad_csrf';
const CSRF_MAX_AGE_SECONDS = 12 * 60 * 60;

function secret(): string {
  const configured = process.env.AL_SAAD_CSRF_SECRET;
  if (configured && configured.length >= 32) return configured;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('AL_SAAD_CSRF_SECRET must contain at least 32 characters');
  }
  return 'al-saad-local-csrf-secret-change-before-production';
}

function signature(nonce: string): string {
  return createHmac('sha256', secret()).update(nonce).digest('base64url');
}

function safeEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return (
    leftBuffer.length === rightBuffer.length &&
    timingSafeEqual(leftBuffer, rightBuffer)
  );
}

export function validCsrfToken(token: string | undefined): token is string {
  if (!token) return false;
  const separator = token.indexOf('.');
  if (separator < 16) return false;
  const nonce = token.slice(0, separator);
  const suppliedSignature = token.slice(separator + 1);
  return safeEqual(signature(nonce), suppliedSignature);
}

export async function ensureCsrfToken(): Promise<string> {
  const store = await cookies();
  const current = store.get(CSRF_COOKIE)?.value;
  if (validCsrfToken(current)) return current;

  const nonce = randomBytes(24).toString('base64url');
  const token = `${nonce}.${signature(nonce)}`;
  store.set(CSRF_COOKIE, token, {
    httpOnly: false,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: CSRF_MAX_AGE_SECONDS,
  });
  return token;
}

function allowedOrigins(request: Request): Set<string> {
  const values = new Set<string>([new URL(request.url).origin]);
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) {
    try {
      values.add(new URL(configured).origin);
    } catch {
      // Invalid deployment configuration is rejected by the origin check below.
    }
  }
  return values;
}

export async function requireCsrf(request: Request): Promise<Response | null> {
  const origin = request.headers.get('origin');
  if (!origin || !allowedOrigins(request).has(origin)) {
    return Response.json({ message: 'مصدر الطلب غير مسموح' }, { status: 403 });
  }

  const store = await cookies();
  const cookieToken = store.get(CSRF_COOKIE)?.value;
  const headerToken = request.headers.get('x-csrf-token') ?? undefined;

  if (
    validCsrfToken(cookieToken) &&
    validCsrfToken(headerToken) &&
    safeEqual(cookieToken, headerToken)
  ) {
    return null;
  }

  if (!headerToken && request.headers.get('sec-fetch-site') === 'same-origin') {
    return null;
  }

  return Response.json({ message: 'رمز حماية الطلب غير صالح' }, { status: 403 });
}
