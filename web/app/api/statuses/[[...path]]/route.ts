import {
  authenticatedRawRequest,
  authenticatedRequest,
} from '@/lib/authenticated-api';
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
  if (method === 'POST' && path.length === 1 && path[0] === 'media') {
    return '/statuses/media';
  }
  if (
    method === 'POST' &&
    path.length === 2 &&
    STATUS_ID.test(path[0]) &&
    path[1] === 'view'
  ) {
    return `/statuses/${encodeURIComponent(path[0])}/view`;
  }
  if (method === 'GET' && path.length === 1 && path[0] === 'feed') {
    return '/statuses/feed';
  }
  if (method === 'GET' && path.length === 1 && path[0] === 'mine') {
    return '/statuses/me';
  }
  if (
    method === 'GET' &&
    path.length === 2 &&
    STATUS_ID.test(path[0]) &&
    path[1] === 'viewers'
  ) {
    return `/statuses/${encodeURIComponent(path[0])}/viewers`;
  }
  if (
    method === 'GET' &&
    path.length === 2 &&
    STATUS_ID.test(path[0]) &&
    path[1] === 'media'
  ) {
    return `/statuses/${encodeURIComponent(path[0])}/media`;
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

  if (path.endsWith('/media')) {
    const response = await authenticatedRawRequest(path);
    const headers = new Headers();
    for (const name of [
      'content-type',
      'content-length',
      'content-disposition',
      'cache-control',
    ]) {
      const value = response.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new Response(response.body, { status: response.status, headers });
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

  if (path === '/statuses/media') {
    const body = await request.formData();
    return authenticatedRequest(path, { method: 'POST', body });
  }

  if (path.endsWith('/view')) {
    return authenticatedRequest(path, { method: 'POST' });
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
