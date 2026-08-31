import { authenticatedRequest } from '@/lib/authenticated-api';
import { requireCsrf } from '@/lib/csrf';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ path?: string[] }> };

const STATUS_ID = /^sts_[0-9a-f]{16}$/i;

async function target(
  context: Context,
  method: 'GET' | 'POST' | 'DELETE',
): Promise<string | null> {
  const { path = [] } = await context.params;

  if (method === 'POST' && path.length === 0) return '/statuses';
  if (method === 'GET' && path.length === 1 && path[0] === 'feed') {
    return '/statuses/feed';
  }
  if (method === 'GET' && path.length === 1 && path[0] === 'mine') {
    return '/statuses/me';
  }
  if (method === 'DELETE' && path.length === 1 && STATUS_ID.test(path[0])) {
    return `/statuses/${encodeURIComponent(path[0])}`;
  }
  return null;
}

export async function GET(
  _request: Request,
  context: Context,
): Promise<Response> {
  const path = await target(context, 'GET');
  if (!path) {
    return Response.json({ message: 'المسار غير متاح' }, { status: 404 });
  }
  return authenticatedRequest(path);
}

export async function POST(
  request: Request,
  context: Context,
): Promise<Response> {
  const rejected = await requireCsrf(request);
  if (rejected) return rejected;

  const path = await target(context, 'POST');
  if (!path) {
    return Response.json({ message: 'المسار غير متاح' }, { status: 404 });
  }

  const body = JSON.stringify((await request.json()) as unknown);
  return authenticatedRequest(path, { method: 'POST', body });
}

export async function DELETE(
  request: Request,
  context: Context,
): Promise<Response> {
  const rejected = await requireCsrf(request);
  if (rejected) return rejected;

  const path = await target(context, 'DELETE');
  if (!path) {
    return Response.json({ message: 'المسار غير متاح' }, { status: 404 });
  }
  return authenticatedRequest(path, { method: 'DELETE' });
}
