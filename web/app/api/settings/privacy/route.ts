import { authenticatedRequest } from '@/lib/authenticated-api';

export const dynamic = 'force-dynamic';

export function GET() {
  return authenticatedRequest('/users/me/privacy');
}

export async function PATCH(request: Request) {
  const body = (await request.json()) as unknown;
  return authenticatedRequest('/users/me/privacy', {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}
