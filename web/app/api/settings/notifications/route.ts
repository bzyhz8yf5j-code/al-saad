import { authenticatedRequest } from '@/lib/authenticated-api';

export const dynamic = 'force-dynamic';

export function GET() {
  return authenticatedRequest('/notifications/preferences/me');
}

export async function PATCH(request: Request) {
  const body = (await request.json()) as unknown;
  return authenticatedRequest('/notifications/preferences/me', {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}
