import { authenticatedRequest } from '@/lib/authenticated-api';
import { clearAuthCookies } from '@/lib/auth-proxy';
import { requireCsrf } from '@/lib/csrf';

export const dynamic = 'force-dynamic';

export async function DELETE(request: Request) {
  const rejected = await requireCsrf(request);
  if (rejected) return rejected;

  const body = (await request.json()) as unknown;
  const response = await authenticatedRequest('/users/me', {
    method: 'DELETE',
    body: JSON.stringify(body),
  });

  if (response.ok) {
    await clearAuthCookies();
  }

  return response;
}
