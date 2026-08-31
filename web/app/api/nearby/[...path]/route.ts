import { authenticatedRequest } from '@/lib/authenticated-api';
import { requireCsrf } from '@/lib/csrf';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ path: string[] }> };
const MOSQUE_ID = /^msq_[0-9a-f]{16}$/i;

async function target(request: Request, context: Context, method: string) {
  const { path } = await context.params;

  if (method === 'GET' && path?.length === 1 && path[0] === 'recent') {
    const params = new URL(request.url).searchParams;
    const limit = params.get('limit') ?? '40';
    return `/mosques/recent?limit=${encodeURIComponent(limit)}`;
  }

  if (method === 'GET' && path?.length === 1 && path[0] === 'mosques') {
    const params = new URL(request.url).searchParams;
    const lat = params.get('lat');
    const lng = params.get('lng');
    if (!lat || !lng) return null;
    const radiusKm = params.get('radiusKm') ?? '20';
    const limit = params.get('limit') ?? '50';
    return (
      `/mosques/nearby?lat=${encodeURIComponent(lat)}` +
      `&lng=${encodeURIComponent(lng)}` +
      `&radiusKm=${encodeURIComponent(radiusKm)}` +
      `&limit=${encodeURIComponent(limit)}`
    );
  }

  if (method === 'POST' && path?.length === 1 && path[0] === 'mosques') {
    return '/mosques';
  }

  if (
    method === 'POST' &&
    path?.length === 3 &&
    path[0] === 'mosques' &&
    MOSQUE_ID.test(path[1]) &&
    path[2] === 'confirm'
  ) {
    return `/mosques/${encodeURIComponent(path[1])}/confirm`;
  }

  return null;
}

export async function GET(request: Request, context: Context) {
  const path = await target(request, context, 'GET');
  if (!path) return Response.json({ message: 'المسار غير متاح' }, { status: 404 });
  return authenticatedRequest(path);
}

export async function POST(request: Request, context: Context) {
  const rejected = await requireCsrf(request);
  if (rejected) return rejected;

  const path = await target(request, context, 'POST');
  if (!path) return Response.json({ message: 'المسار غير متاح' }, { status: 404 });

  const contentType = request.headers.get('content-type') ?? '';
  const body = contentType.includes('application/json')
    ? JSON.stringify((await request.json()) as unknown)
    : undefined;
  return authenticatedRequest(path, {
    method: 'POST',
    ...(body ? { body } : {}),
  });
}
