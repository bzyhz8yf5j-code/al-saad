import { authenticatedRequest } from '@/lib/authenticated-api';
import { requireCsrf } from '@/lib/csrf';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ path: string[] }> };

const REQUEST_ID = /^dua_[0-9a-f]{16}$/i;

async function target(
  context: Context,
  method: string,
): Promise<string | null> {
  const { path } = await context.params;

  if (method === 'GET' && path?.length === 1 && path[0] === 'feed') {
    return '/dua-requests/feed';
  }
  if (method === 'GET' && path?.length === 1 && path[0] === 'mine') {
    return '/dua-requests/me';
  }
  if (method === 'GET' && path?.length === 1 && path[0] === 'saved') {
    return '/dua-requests/saved';
  }
  if (method === 'POST' && path?.length === 1 && path[0] === 'requests') {
    return '/dua-requests';
  }
  if (
    method === 'POST' &&
    path?.length === 3 &&
    path[0] === 'requests' &&
    REQUEST_ID.test(path[1]) &&
    path[2] === 'prayers'
  ) {
    return '/dua-requests/' + encodeURIComponent(path[1]) + '/prayers';
  }
  if (
    (method === 'POST' || method === 'DELETE') &&
    path?.length === 3 &&
    path[0] === 'requests' &&
    REQUEST_ID.test(path[1]) &&
    path[2] === 'saves'
  ) {
    return '/dua-requests/' + encodeURIComponent(path[1]) + '/saves';
  }
  if (
    method === 'PATCH' &&
    path?.length === 3 &&
    path[0] === 'requests' &&
    REQUEST_ID.test(path[1]) &&
    path[2] === 'status'
  ) {
    return '/dua-requests/' + encodeURIComponent(path[1]) + '/status';
  }
  if (
    method === 'POST' &&
    path?.length === 3 &&
    path[0] === 'requests' &&
    REQUEST_ID.test(path[1]) &&
    path[2] === 'report'
  ) {
    return '/reports/dua-requests/' + encodeURIComponent(path[1]);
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

async function mutation(
  request: Request,
  context: Context,
  method: 'POST' | 'PATCH' | 'DELETE',
): Promise<Response> {
  const rejected = await requireCsrf(request);
  if (rejected) return rejected;

  const path = await target(context, method);
  if (!path) {
    return Response.json({ message: 'المسار غير متاح' }, { status: 404 });
  }

  const contentType = request.headers.get('content-type') ?? '';
  const body = contentType.includes('application/json')
    ? JSON.stringify((await request.json()) as unknown)
    : undefined;
  return authenticatedRequest(path, {
    method,
    ...(body ? { body } : {}),
  });
}

export function POST(request: Request, context: Context): Promise<Response> {
  return mutation(request, context, 'POST');
}

export function PATCH(request: Request, context: Context): Promise<Response> {
  return mutation(request, context, 'PATCH');
}

export function DELETE(request: Request, context: Context): Promise<Response> {
  return mutation(request, context, 'DELETE');
}
