import { NextResponse } from 'next/server';
import { clearAuthCookies, refreshAccessToken } from '@/lib/auth-proxy';

export const dynamic = 'force-dynamic';

function safeReturnTo(value: string | null): string {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return '/dashboard';
  return value;
}

export async function GET(request: Request): Promise<Response> {
  const returnTo = safeReturnTo(new URL(request.url).searchParams.get('returnTo'));
  const token = await refreshAccessToken();
  if (!token) {
    await clearAuthCookies();
    return NextResponse.redirect(new URL('/login', request.url));
  }
  return NextResponse.redirect(new URL(returnTo, request.url));
}
