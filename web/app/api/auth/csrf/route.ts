import { ensureCsrfToken } from '@/lib/csrf';

export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
  const token = await ensureCsrfToken();
  return Response.json({ token }, { headers: { 'cache-control': 'no-store' } });
}
