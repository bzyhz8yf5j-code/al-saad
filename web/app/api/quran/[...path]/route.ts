import { authenticatedRequest } from '@/lib/authenticated-api';
import { requireCsrf } from '@/lib/csrf';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ path: string[] }> };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function target(context: Context, method: string): Promise<string | null> {
  const { path } = await context.params;
  if (method === 'GET' && path?.length === 1 && ['progress', 'bookmarks'].includes(path[0])) {
    return `/quran/me/${encodeURIComponent(path[0])}`;
  }
  if (method === 'GET' && path?.length === 2 && path[0] === 'wird' && path[1] === 'today') {
    return '/quran/me/wird/today';
  }
  if (method === 'GET' && path?.length === 1 && path[0] === 'khatmahs') {
    return '/quran/me/khatmahs';
  }
  if (method === 'PUT' && path?.length === 1 && path[0] === 'progress') return '/quran/me/progress';
  if (
    method === 'PUT' &&
    path?.length === 2 &&
    path[0] === 'bookmarks' &&
    UUID.test(path[1])
  ) {
    return `/quran/me/bookmarks/${encodeURIComponent(path[1])}`;
  }
  if (
    method === 'PUT' &&
    path?.length === 3 &&
    path[0] === 'khatmahs' &&
    UUID.test(path[1]) &&
    path[2] === 'status'
  ) {
    return `/quran/me/khatmahs/${encodeURIComponent(path[1])}/status`;
  }
  if (method === 'POST' && path?.length === 1 && path[0] === 'bookmarks') return '/quran/me/bookmarks';
  if (method === 'POST' && path?.length === 1 && path[0] === 'khatmahs') {
    return '/quran/me/khatmahs';
  }
  if (
    method === 'POST' &&
    path?.length === 3 &&
    path[0] === 'khatmahs' &&
    UUID.test(path[1]) &&
    path[2] === 'progress'
  ) {
    return `/quran/me/khatmahs/${encodeURIComponent(path[1])}/progress`;
  }
  if (
    method === 'POST' &&
    path?.length === 3 &&
    path[0] === 'wird' &&
    path[1] === 'today' &&
    path[2] === 'complete'
  ) {
    return '/quran/me/wird/today/complete';
  }
  if (method === 'DELETE' && path?.length === 2 && path[0] === 'bookmarks' && UUID.test(path[1])) {
    return `/quran/me/bookmarks/${encodeURIComponent(path[1])}`;
  }
  return null;
}

async function mutation(request: Request, context: Context, method: 'PUT' | 'POST' | 'DELETE'): Promise<Response> {
  const rejected = await requireCsrf(request);
  if (rejected) return rejected;
  const path = await target(context, method);
  if (!path) return Response.json({ message: 'المسار غير متاح' }, { status: 404 });
  const body = method === 'DELETE' ? undefined : JSON.stringify((await request.json()) as unknown);
  return authenticatedRequest(path, { method, ...(body ? { body } : {}) });
}

export async function GET(_request: Request, context: Context): Promise<Response> {
  const path = await target(context, 'GET');
  return path ? authenticatedRequest(path) : Response.json({ message: 'المسار غير متاح' }, { status: 404 });
}

export async function PUT(request: Request, context: Context): Promise<Response> {
  return mutation(request, context, 'PUT');
}

export async function POST(request: Request, context: Context): Promise<Response> {
  return mutation(request, context, 'POST');
}

export async function DELETE(request: Request, context: Context): Promise<Response> {
  return mutation(request, context, 'DELETE');
}
