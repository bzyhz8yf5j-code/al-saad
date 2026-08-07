import { proxyAuthentication } from '@/lib/auth-proxy';

export async function POST(request: Request): Promise<Response> {
  const body = (await request.json()) as unknown;
  return proxyAuthentication('/auth/2fa/login/verify', body);
}
