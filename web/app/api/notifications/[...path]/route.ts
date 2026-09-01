import { authenticatedRequest } from '@/lib/authenticated-api';
import { requireCsrf } from '@/lib/csrf';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ path: string[] }> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function target(request: Request, context: Context, method: string): Promise<string | null> {
  const { path } = await context.params;

  if (method === 'GET' && path?.length === 1 && path[0] === 'list') {
    const unreadOnly = new URL(request.url).searchParams.get('unreadOnly') === 'true';
    return `/notifications${unreadOnly ? '?unreadOnly=true' : ''}`;
  }

  if (method === 'GET' && path?.length === 1 && path[0] === 'unread-count') {
    return '/notifications/unread-count';
  }

  if (method === 'PATCH' && path?.length === 1 && path[0] === 'read-all') {
    return '/notifications/read-all';
  }

  if (
    method === 'PATCH' &&
    path?.length === 2 &&
    UUID.test(path[0]) &&
    ['read', 'archive'].includes(path[1])
  ) {
    return `/notifications/${encodeURIComponent(path[0])}/${path[1]}`;
  }

  return null;
}

export async function GET(request: Request, context: Context): Promise<Response> {
  const path = await target(request, context, 'GET');
  if (!path) return Response.json({ message: 'المسار غير متاح' }, { status: 404 });
  return authenticatedRequest(path);
}

export async function PATCH(request: Request, context: Context): Promise<Response> {
  const rejected = await requireCsrf(request);
  if (rejected) return rejected;

  const path = await target(request, context, 'PATCH');
  if (!path) return Response.json({ message: 'المسار غير متاح' }, { status: 404 });
  return authenticatedRequest(path, { method: 'PATCH' });
}
