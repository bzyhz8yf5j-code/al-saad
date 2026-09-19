import {
  authenticatedRawRequest,
  authenticatedRequest,
} from '@/lib/authenticated-api';
import { requireCsrf } from '@/lib/csrf';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ path: string[] }> };

const MEMORIAL_ID = /^mem_[0-9a-f]{16}$/i;
const FILE_ID = /^fil_[0-9a-f]{16}$/i;

async function target(
  context: Context,
  method: string,
): Promise<string | null> {
  const { path } = await context.params;

  if (method === 'GET' && path?.length === 1 && path[0] === 'feed') {
    return '/memorials/feed';
  }
  if (method === 'GET' && path?.length === 1 && path[0] === 'mine') {
    return '/memorials/me';
  }
  if (
    method === 'GET' &&
    path?.length === 2 &&
    path[0] === 'media' &&
    FILE_ID.test(path[1])
  ) {
    return '/memorials/photos/' + encodeURIComponent(path[1]);
  }
  if (
    method === 'GET' &&
    path?.length === 2 &&
    path[0] === 'photo' &&
    MEMORIAL_ID.test(path[1])
  ) {
    return '/memorials/' + encodeURIComponent(path[1]) + '/photo';
  }
  if (method === 'POST' && path?.length === 1 && path[0] === 'memorials') {
    return '/memorials';
  }
  if (method === 'POST' && path?.length === 1 && path[0] === 'media') {
    return '/media';
  }
  if (
    method === 'POST' &&
    path?.length === 3 &&
    path[0] === 'memorials' &&
    MEMORIAL_ID.test(path[1]) &&
    path[2] === 'fatiha'
  ) {
    return '/memorials/' + encodeURIComponent(path[1]) + '/fatiha';
  }
  if (
    method === 'PATCH' &&
    path?.length === 3 &&
    path[0] === 'memorials' &&
    MEMORIAL_ID.test(path[1]) &&
    path[2] === 'status'
  ) {
    return '/memorials/' + encodeURIComponent(path[1]) + '/status';
  }
  if (
    method === 'PATCH' &&
    path?.length === 2 &&
    path[0] === 'memorials' &&
    MEMORIAL_ID.test(path[1])
  ) {
    return '/memorials/' + encodeURIComponent(path[1]);
  }
  if (
    method === 'DELETE' &&
    path?.length === 2 &&
    path[0] === 'memorials' &&
    MEMORIAL_ID.test(path[1])
  ) {
    return '/memorials/' + encodeURIComponent(path[1]);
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
  if (path.includes('/photos/') || path.endsWith('/photo')) {
    return authenticatedRawRequest(path);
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

  const contentType = request.headers.get('content-type') ?? '';
  if (contentType.includes('multipart/form-data')) {
    const form = await request.formData();
    if (path === '/media') {
      form.set('visibility', 'PROTECTED');
    }
    return authenticatedRequest(path, { method: 'POST', body: form });
  }

  const body = contentType.includes('application/json')
    ? JSON.stringify((await request.json()) as unknown)
    : undefined;
  return authenticatedRequest(path, {
    method: 'POST',
    ...(body ? { body } : {}),
  });
}

export async function PATCH(
  request: Request,
  context: Context,
): Promise<Response> {
  const rejected = await requireCsrf(request);
  if (rejected) return rejected;

  const path = await target(context, 'PATCH');
  if (!path) {
    return Response.json({ message: 'المسار غير متاح' }, { status: 404 });
  }
  return authenticatedRequest(path, {
    method: 'PATCH',
    body: JSON.stringify((await request.json()) as unknown),
  });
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
