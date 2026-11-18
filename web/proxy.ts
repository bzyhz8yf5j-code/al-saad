import { NextRequest, NextResponse } from 'next/server';
import { ACCESS_COOKIE, REFRESH_COOKIE } from '@/lib/auth-constants';

function expiresSoon(token: string | undefined): boolean {
  if (!token) return true;
  try {
    const payload = token.split('.')[1];
    if (!payload) return true;
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
    const decoded = JSON.parse(atob(padded)) as { exp?: number };
    return !decoded.exp || decoded.exp * 1000 <= Date.now() + 60_000;
  } catch {
    return true;
  }
}

function loginRedirect(request: NextRequest): NextResponse {
  const response = NextResponse.redirect(new URL('/login', request.url));
  response.cookies.delete(ACCESS_COOKIE);
  response.cookies.delete(REFRESH_COOKIE);
  return response;
}

export function proxy(request: NextRequest): NextResponse {
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  if (!expiresSoon(access)) return NextResponse.next();

  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) return loginRedirect(request);

  const refreshUrl = new URL('/api/auth/refresh', request.url);
  refreshUrl.searchParams.set('returnTo', `${request.nextUrl.pathname}${request.nextUrl.search}`);
  return NextResponse.redirect(refreshUrl);
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/sections/:path*',
    '/noor/:path*',
    '/settings/:path*',
    '/security/:path*',
    '/quran/:path*',
    '/wird/:path*',
    '/khatma/:path*',
    '/verse/:path*',
    '/mihrab/:path*',
    '/fajr/:path*',
    '/pause/:path*',
    '/today/:path*',
    '/dua-box/:path*',
    '/dua-cloud/:path*',
    '/lasting-light/:path*',
    '/rahmat/:path*',
    '/dar/:path*',
    '/majalis/:path*',
    '/family/:path*',
    '/community/:path*',
    '/messages/:path*',
    '/notifications/:path*',
    '/supervision/:path*',
    '/nearby/:path*',
    '/place/:path*',
    '/saad-card/:path*',
    '/saad-tree/:path*',
    '/achievements/:path*',
    '/impact-report/:path*',
    '/seed/:path*',
    '/library/:path*',
  ],
};
