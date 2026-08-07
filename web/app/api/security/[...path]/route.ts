import { authenticatedRequest } from '@/lib/authenticated-api';
import { requireCsrf } from '@/lib/csrf';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ path: string[] }> };
const UUID = '[0-9a-fA-F-]{36}';

function joined(path: string[]): string {
  return path.map(encodeURIComponent).join('/');
}

function allowed(method: string, value: string): boolean {
  if (method === 'GET') return ['overview', 'sessions', 'devices'].includes(value);
  if (method === 'POST') {
    return value === 'devices' ||
      value === 'sessions/revoke-others' ||
      new RegExp(`^sessions/${UUID}/revoke$`).test(value) ||
      new RegExp(`^devices/${UUID}/revoke$`).test(value);
  }
  if (method === 'PATCH') {
    return new RegExp(`^devices/${UUID}/trust$`).test(value);
  }
  return false;
}

async function target(context: Context, method: string): Promise<string | null> {
  const { path } = await context.params;
  const value = joined(path ?? []);
  return allowed(method, value) ? `/security/${value}` : null;
}

export async function GET(_request: Request, context: Context): Promise<Response> {
  const path = await target(context, 'GET');
  return path
    ? authenticatedRequest(path)
    : Response.json({ message: 'المسار غير متاح' }, { status: 404 });
}

export async function POST(request: Request, context: Context): Promise<Response> {
  const rejected = await requireCsrf(request);
  if (rejected) return rejected;
  const path = await target(context, 'POST');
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

export async function PATCH(request: Request, context: Context): Promise<Response> {
  const rejected = await requireCsrf(request);
  if (rejected) return rejected;
  const path = await target(context, 'PATCH');
  if (!path) return Response.json({ message: 'المسار غير متاح' }, { status: 404 });
  const body = (await request.json()) as unknown;
  return authenticatedRequest(path, { method: 'PATCH', body: JSON.stringify(body) });
}
