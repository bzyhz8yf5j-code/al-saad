import { cookies } from 'next/headers';
import { cache } from 'react';
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  REFRESH_MAX_AGE_SECONDS,
  type AuthTokens,
} from '@/lib/auth-constants';

export { ACCESS_COOKIE, REFRESH_COOKIE, type AuthTokens } from '@/lib/auth-constants';

interface TwoFactorChallenge {
  requiresTwoFactor: true;
  challengeToken: string;
  expiresIn: number;
}

export interface PublicMember {
  publicId: string;
  email?: string | null;
  profile?: {
    fullName?: string | null;
    displayName?: string | null;
    avatarUrl?: string | null;
  } | null;
  roles?: Array<{
    code: string;
    nameAr?: string | null;
    nameEn?: string | null;
  }>;
}

export function backendApiUrl(path: string): string {
  const base = process.env.AL_SAAD_API_URL ?? 'http://127.0.0.1:3000/api/v1';
  return `${base.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
}

export function unwrapData(value: unknown): unknown {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  return Object.prototype.hasOwnProperty.call(value, 'data')
    ? (value as { data: unknown }).data
    : value;
}

function isAuthTokens(value: unknown): value is AuthTokens {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<AuthTokens>;
  return (
    typeof candidate.accessToken === 'string' &&
    typeof candidate.refreshToken === 'string' &&
    typeof candidate.expiresIn === 'number'
  );
}

function isTwoFactorChallenge(value: unknown): value is TwoFactorChallenge {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<TwoFactorChallenge>;
  return (
    candidate.requiresTwoFactor === true &&
    typeof candidate.challengeToken === 'string' &&
    typeof candidate.expiresIn === 'number'
  );
}

function errorMessage(value: unknown): string {
  if (!value || typeof value !== 'object') return 'تعذر إكمال الطلب حالياً';

  const envelope = value as {
    message?: unknown;
    error?: { message?: unknown };
  };
  const message = envelope.message ?? envelope.error?.message;
  const normalized = Array.isArray(message)
    ? message.filter((item) => typeof item === 'string').join('، ')
    : typeof message === 'string'
      ? message
      : '';

  const localized: Record<string, string> = {
    'Invalid credentials': 'بيانات الدخول غير صحيحة. تحقق من اسم المستخدم أو البريد أو الهاتف وكلمة المرور',
    'Email is already registered': 'هذا البريد مسجل مسبقاً؛ استخدم تسجيل الدخول',
    'Email or username is unavailable': 'البريد الإلكتروني أو اسم المستخدم غير متاح',
    'Email, phone, or username is unavailable': 'البريد أو الهاتف أو اسم المستخدم غير متاح',
    'Account is not available': 'الحساب غير متاح حالياً',
    'Email registration is temporarily unavailable; try again later': 'إنشاء الحساب بالبريد غير متاح مؤقتاً؛ حاول مرة أخرى لاحقاً.',
    'Phone registration is temporarily unavailable; use email': 'أضف بريداً إلكترونياً للاستعادة مع رقم الهاتف، أو سجّل بالبريد الإلكتروني.',
    'Internal server error': 'خدمة الدخول غير متاحة مؤقتاً، حاول مرة أخرى',
    'Too Many Requests': 'محاولات كثيرة؛ انتظر قليلاً ثم أعد المحاولة',
  };

  return localized[normalized] ?? (normalized || 'تعذر إكمال الطلب حالياً');
}

export async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

export async function proxyAuthentication(
  path: string,
  body: unknown,
): Promise<Response> {
  let upstream: Response;
  try {
    upstream = await fetch(backendApiUrl(path), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
    });
  } catch {
    return Response.json(
      { message: 'خدمة الدخول غير متاحة مؤقتاً، حاول مرة أخرى بعد قليل' },
      { status: 503 },
    );
  }

  const raw = await readJson(upstream);
  if (!upstream.ok) {
    return Response.json({ message: errorMessage(raw) }, { status: upstream.status });
  }
  const data = unwrapData(raw);

  if (isTwoFactorChallenge(data)) return Response.json(data);
  if (!isAuthTokens(data)) {
    return Response.json({ message: 'استجابة الدخول غير صالحة' }, { status: 502 });
  }

  await setAuthCookies(data);
  return Response.json({ authenticated: true });
}

export async function refreshAccessToken(): Promise<string | null> {
  const store = await cookies();
  const refreshToken = store.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) return null;

  try {
    const response = await fetch(backendApiUrl('/auth/refresh'), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
      cache: 'no-store',
    });
    const data = unwrapData(await readJson(response));
    if (!response.ok || !isAuthTokens(data)) {
      await clearAuthCookies();
      return null;
    }
    await setAuthCookies(data);
    return data.accessToken;
  } catch {
    return null;
  }
}

export async function setAuthCookies(tokens: AuthTokens): Promise<void> {
  const store = await cookies();
  const secure = process.env.NODE_ENV === 'production';
  const common = {
    httpOnly: true,
    secure,
    sameSite: 'lax' as const,
    path: '/',
  };

  store.set(ACCESS_COOKIE, tokens.accessToken, {
    ...common,
    maxAge: Math.max(60, tokens.expiresIn),
  });
  store.set(REFRESH_COOKIE, tokens.refreshToken, {
    ...common,
    maxAge: REFRESH_MAX_AGE_SECONDS,
  });
}

export async function clearAuthCookies(): Promise<void> {
  const store = await cookies();
  store.set(ACCESS_COOKIE, '', { path: '/', maxAge: 0 });
  store.set(REFRESH_COOKIE, '', { path: '/', maxAge: 0 });
}

export async function accessToken(): Promise<string | null> {
  return (await cookies()).get(ACCESS_COOKIE)?.value ?? null;
}

// React request-scoped memoization: never persist identity across requests or accounts.
const loadCurrentMember = cache(async (): Promise<PublicMember | null> => {
  let token = await accessToken();
  if (!token) return null;

  try {
    let response = await fetch(backendApiUrl('/auth/me'), {
      headers: { authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (response.status === 401) {
      token = await refreshAccessToken();
      if (!token) return null;
      response = await fetch(backendApiUrl('/auth/me'), {
        headers: { authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
    }
    if (!response.ok) return null;
    return unwrapData(await response.json()) as PublicMember;
  } catch {
    return null;
  }
});

export async function currentMember(): Promise<PublicMember | null> {
  return loadCurrentMember();
}
