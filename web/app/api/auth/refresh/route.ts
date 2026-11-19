import { NextResponse } from 'next/server';
import { clearAuthCookies, refreshAccessToken } from '@/lib/auth-proxy';

export const dynamic = 'force-dynamic';

function safeReturnTo(value: string | null, requestUrl: string): string {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return '/dashboard';
  try {
    const base = new URL(requestUrl);
    const target = new URL(value, base);
    if (target.origin !== base.origin) return '/dashboard';
    return target.pathname.startsWith('//')
      ? '/dashboard'
      : target.pathname + target.search + target.hash;
  } catch {
    return '/dashboard';
  }
}

export async function GET(request: Request): Promise<Response> {
  const returnTo = safeReturnTo(new URL(request.url).searchParams.get('returnTo'), request.url);
  const token = await refreshAccessToken();
  if (!token) {
    await clearAuthCookies();
    return NextResponse.redirect(new URL('/login', request.url));
  }
  return NextResponse.redirect(new URL(returnTo, request.url));
}
