import { authenticatedRequest } from '@/lib/authenticated-api';

export const dynamic = 'force-dynamic';

export function GET() {
  return authenticatedRequest('/prayer-times/settings');
}

export async function PATCH(request: Request) {
  const body = (await request.json()) as unknown;
  return authenticatedRequest('/prayer-times/settings', {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}
