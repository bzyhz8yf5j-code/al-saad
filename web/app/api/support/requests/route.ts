import { authenticatedRequest } from '@/lib/authenticated-api';
import { requireCsrf } from '@/lib/csrf';

export const dynamic = 'force-dynamic';

export async function GET() {
  return authenticatedRequest('/support/requests?limit=20');
}

export async function POST(request: Request) {
  const rejected = await requireCsrf(request);
  if (rejected) return rejected;

  const body = JSON.stringify((await request.json()) as unknown);
  return authenticatedRequest('/support/requests', {
    method: 'POST',
    body,
  });
}
