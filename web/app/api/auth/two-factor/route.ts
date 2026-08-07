import { proxyAuthentication } from '@/lib/auth-proxy';
import { requireCsrf } from '@/lib/csrf';

export async function POST(request: Request): Promise<Response> {
  const rejected = await requireCsrf(request);
  if (rejected) return rejected;
  const body = (await request.json()) as unknown;
  return proxyAuthentication('/auth/2fa/login/verify', body);
}
