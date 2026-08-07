import { NextRequest, NextResponse } from 'next/server';
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  REFRESH_MAX_AGE_SECONDS,
  type AuthTokens,
} from '@/lib/auth-constants';

function backendUrl(): string {
  const base = process.env.AL_SAAD_API_URL ?? 'http://127.0.0.1:3000/api/v1';
  return `${base.replace(/\/$/, '')}/auth/refresh`;
}

function expiresSoon(token: string | undefined): boolean {
  if (!token) return true;
  try {
    const payload = token.split('.')[1];
    if (!payload) return true;
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = JSON.parse(atob(normalized)) as { exp?: number };
    return !decoded.exp || decoded.exp * 1000 <= Date.now() + 60_000;
  } catch {
    return true;
  }
}

function authTokens(value: unknown): AuthTokens | null {
  if (!value || typeof value !== 'object') return null;
  const envelope = value as { data?: unknown };
  const candidate = (envelope.data ?? value) as Partial<AuthTokens>;
  const valid =
    typeof candidate.accessToken === 'string' &&
    typeof candidate.refreshToken === 'string' &&
    typeof candidate.expiresIn === 'number';
  return valid ? (candidate as AuthTokens) : null;
}

function loginRedirect(request: NextRequest): NextResponse {
  const response = NextResponse.redirect(new URL('/login', request.url));
  response.cookies.delete(ACCESS_COOKIE);
  response.cookies.delete(REFRESH_COOKIE);
  return response;
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  if (!expiresSoon(access)) return NextResponse.next();

  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) return loginRedirect(request);

  try {
    const upstream = await fetch(backendUrl(), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
      cache: 'no-store',
    });
    const tokens = authTokens(await upstream.json().catch(() => null));
    if (!upstream.ok || !tokens) return loginRedirect(request);

    const response = NextResponse.next();
    const common = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      path: '/',
    };
    response.cookies.set(ACCESS_COOKIE, tokens.accessToken, {
      ...common,
      maxAge: Math.max(60, tokens.expiresIn),
    });
    response.cookies.set(REFRESH_COOKIE, tokens.refreshToken, {
      ...common,
      maxAge: REFRESH_MAX_AGE_SECONDS,
    });
    return response;
  } catch {
    return loginRedirect(request);
  }
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/noor/:path*',
    '/settings/:path*',
    '/mihrab/:path*',
    '/security/:path*',
  ],
};
