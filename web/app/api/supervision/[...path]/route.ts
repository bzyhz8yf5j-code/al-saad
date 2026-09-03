import { authenticatedRequest } from '@/lib/authenticated-api';
import { requireCsrf } from '@/lib/csrf';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ path: string[] }> };

const USER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SUPPORT_ID = /^seed_[0-9a-f]{16}$/i;
const STATUSES = new Set(['PENDING', 'ACTIVE', 'SUSPENDED', 'BLOCKED', 'DEACTIVATED']);
const SUPPORT_STATUSES = new Set(['SUBMITTED', 'APPROVED', 'REJECTED']);
const ROLE_CODES = new Set(['PLATFORM_ADMIN', 'MODERATION_REVIEWER']);

function integerParam(value: string | null, fallback: number, min: number, max: number) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

async function target(request: Request, context: Context, method: 'GET' | 'PATCH') {
  const { path } = await context.params;

  if (method === 'GET' && path?.length === 1 && path[0] === 'dashboard') {
    return '/admin/dashboard';
  }

  if (method === 'GET' && path?.length === 1 && path[0] === 'roles') {
    return '/admin/roles';
  }

  if (method === 'GET' && path?.length === 1 && path[0] === 'users') {
    const incoming = new URL(request.url).searchParams;
    const params = new URLSearchParams({
      page: String(integerParam(incoming.get('page'), 1, 1, 10_000)),
      limit: String(integerParam(incoming.get('limit'), 20, 1, 100)),
    });
    const search = incoming.get('search')?.trim();
    if (search && search.length <= 120) params.set('search', search);
    const status = incoming.get('status')?.trim().toUpperCase();
    if (status && STATUSES.has(status)) params.set('status', status);
    return `/admin/users?${params.toString()}`;
  }

  if (method === 'GET' && path?.length === 1 && path[0] === 'audit-logs') {
    const incoming = new URL(request.url).searchParams;
    const limit = integerParam(incoming.get('limit'), 50, 1, 100);
    return `/admin/audit-logs?limit=${limit}`;
  }

  if (method === 'GET' && path?.length === 1 && path[0] === 'support-requests') {
    const incoming = new URL(request.url).searchParams;
    const limit = integerParam(incoming.get('limit'), 40, 1, 100);
    const status = incoming.get('status')?.trim().toUpperCase() || 'SUBMITTED';
    const safeStatus = SUPPORT_STATUSES.has(status) ? status : 'SUBMITTED';
    return `/admin/support-requests?status=${safeStatus}&limit=${limit}`;
  }

  if (
    method === 'PATCH' &&
    path?.length === 3 &&
    path[0] === 'users' &&
    USER_ID.test(path[1]) &&
    (path[2] === 'status' || path[2] === 'role')
  ) {
    return `/admin/users/${encodeURIComponent(path[1])}/${path[2]}`;
  }

  if (
    method === 'PATCH' &&
    path?.length === 3 &&
    path[0] === 'support-requests' &&
    SUPPORT_ID.test(path[1]) &&
    path[2] === 'review'
  ) {
    return `/admin/support-requests/${encodeURIComponent(path[1])}/review`;
  }

  return null;
}

export async function GET(request: Request, context: Context): Promise<Response> {
  const path = await target(request, context, 'GET');
  if (!path) {
    return Response.json({ message: 'المسار الإشرافي غير متاح' }, { status: 404 });
  }
  return authenticatedRequest(path);
}

export async function PATCH(request: Request, context: Context): Promise<Response> {
  const rejected = await requireCsrf(request);
  if (rejected) return rejected;

  const path = await target(request, context, 'PATCH');
  if (!path) {
    return Response.json({ message: 'المسار الإشرافي غير متاح' }, { status: 404 });
  }

  const payload = (await request.json().catch(() => null)) as
    | {
        status?: unknown;
        roleCode?: unknown;
        assigned?: unknown;
        reason?: unknown;
        response?: unknown;
      }
    | null;

  if (path.includes('/support-requests/')) {
    if (
      !payload ||
      typeof payload.status !== 'string' ||
      !['APPROVED', 'REJECTED'].includes(payload.status) ||
      typeof payload.response !== 'string' ||
      payload.response.trim().length < 2
    ) {
      return Response.json({ message: 'اكتب رداً واضحاً قبل إغلاق طلب الدعم' }, { status: 400 });
    }
    return authenticatedRequest(path, {
      method: 'PATCH',
      body: JSON.stringify({
        status: payload.status,
        response: payload.response.trim().slice(0, 500),
      }),
    });
  }

  const reason = typeof payload?.reason === 'string'
    ? payload.reason.trim().slice(0, 255)
    : undefined;

  if (path.endsWith('/status')) {
    if (!payload || typeof payload.status !== 'string' || !STATUSES.has(payload.status)) {
      return Response.json({ message: 'حالة الحساب غير صالحة' }, { status: 400 });
    }
    return authenticatedRequest(path, {
      method: 'PATCH',
      body: JSON.stringify({ status: payload.status, ...(reason ? { reason } : {}) }),
    });
  }

  if (
    !payload ||
    typeof payload.roleCode !== 'string' ||
    !ROLE_CODES.has(payload.roleCode) ||
    typeof payload.assigned !== 'boolean'
  ) {
    return Response.json({ message: 'صلاحية الإشراف غير صالحة' }, { status: 400 });
  }

  return authenticatedRequest(path, {
    method: 'PATCH',
    body: JSON.stringify({
      roleCode: payload.roleCode,
      assigned: payload.assigned,
      ...(reason ? { reason } : {}),
    }),
  });
}
