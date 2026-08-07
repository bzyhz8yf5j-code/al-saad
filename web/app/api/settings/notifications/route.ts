import { authenticatedRequest } from '@/lib/authenticated-api';
import { requireCsrf } from '@/lib/csrf';

export const dynamic = 'force-dynamic';

export function GET() {
  return authenticatedRequest('/notifications/preferences/me');
}

export async function PATCH(request: Request) {
  const rejected = await requireCsrf(request);
  if (rejected) return rejected;
  const body = (await request.json()) as unknown;
  return authenticatedRequest('/notifications/preferences/me', {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}
