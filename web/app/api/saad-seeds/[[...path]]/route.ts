import { authenticatedRequest } from '@/lib/authenticated-api';
import { requireCsrf } from '@/lib/csrf';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ path?: string[] }> };

function target(contextPath: string[] | undefined, method: string) {
  const path = contextPath ?? [];
  if (method === 'POST' && path.length === 0) return '/saad-seeds';
  if (method === 'GET' && path.length === 1 && path[0] === 'me') {
    return '/saad-seeds/me?limit=50';
  }
  if (method === 'GET' && path.length === 1 && path[0] === 'approved') {
    return '/saad-seeds/approved?limit=24';
  }
  return null;
}

export async function GET(_request: Request, context: Context) {
  const { path } = await context.params;
  const destination = target(path, 'GET');
  if (!destination) {
    return Response.json({ message: 'المسار غير متاح' }, { status: 404 });
  }
  return authenticatedRequest(destination);
}

export async function POST(request: Request, context: Context) {
  const rejected = await requireCsrf(request);
  if (rejected) return rejected;

  const { path } = await context.params;
  const destination = target(path, 'POST');
  if (!destination) {
    return Response.json({ message: 'المسار غير متاح' }, { status: 404 });
  }

  const body = JSON.stringify((await request.json()) as unknown);
  return authenticatedRequest(destination, { method: 'POST', body });
}
