import { authenticatedRequest } from '@/lib/authenticated-api';
import { requireCsrf } from '@/lib/csrf';

export const dynamic = 'force-dynamic';

type Context = {
  params: Promise<{ groupPublicId: string; action?: string[] }>;
};

const GROUP_ID = /^grp_[0-9a-f]{16}$/i;
const MEMBER_ID = /^[a-z]{3}_[0-9a-f]{16}$/i;

async function backendPath(
  context: Context,
  method: string,
  request?: Request,
): Promise<string | null> {
  const { groupPublicId, action = [] } = await context.params;
  if (!GROUP_ID.test(groupPublicId)) return null;
  const base =
    '/groups/' +
    encodeURIComponent(groupPublicId) +
    '/live-session/v2';

  if (method === 'GET' && action.length === 0) return base;
  if (
    method === 'GET' &&
    action.length === 1 &&
    action[0] === 'transport'
  ) {
    return base + '/transport';
  }
  if (
    method === 'GET' &&
    action.length === 1 &&
    action[0] === 'signals'
  ) {
    const after = request
      ? new URL(request.url).searchParams.get('after')
      : null;
    return (
      base +
      '/signals' +
      (after ? '?after=' + encodeURIComponent(after) : '')
    );
  }

  if (
    method === 'POST' &&
    action.length === 1 &&
    [
      'start',
      'join',
      'leave',
      'raise-hand',
      'lower-hand',
      'archive',
      'signals',
      'sfu-credentials',
    ].includes(action[0])
  ) {
    return base + '/' + action[0];
  }

  if (
    method === 'POST' &&
    action.length === 2 &&
    action[0] === 'transfer-host' &&
    MEMBER_ID.test(action[1])
  ) {
    return base + '/transfer-host/' + encodeURIComponent(action[1]);
  }

  if (
    method === 'POST' &&
    action.length === 3 &&
    action[0] === 'participants' &&
    MEMBER_ID.test(action[1]) &&
    ['mute', 'unmute', 'kick', 'ban', 'dismiss-hand'].includes(action[2])
  ) {
    return (
      base +
      '/participants/' +
      encodeURIComponent(action[1]) +
      '/' +
      action[2]
    );
  }

  if (
    method === 'PATCH' &&
    action.length === 1 &&
    action[0] === 'mic'
  ) {
    return base + '/mic';
  }

  if (
    method === 'PATCH' &&
    action.length === 3 &&
    action[0] === 'participants' &&
    MEMBER_ID.test(action[1]) &&
    action[2] === 'role'
  ) {
    return (
      base +
      '/participants/' +
      encodeURIComponent(action[1]) +
      '/role'
    );
  }

  return null;
}

export async function GET(
  request: Request,
  context: Context,
): Promise<Response> {
  const path = await backendPath(context, 'GET', request);
  if (!path) {
    return Response.json({ message: 'المسار غير متاح' }, { status: 404 });
  }
  return authenticatedRequest(path);
}

async function mutation(
  request: Request,
  context: Context,
  method: 'POST' | 'PATCH',
) {
  const rejected = await requireCsrf(request);
  if (rejected) return rejected;

  const path = await backendPath(context, method, request);
  if (!path) {
    return Response.json({ message: 'المسار غير متاح' }, { status: 404 });
  }

  const contentType = request.headers.get('content-type') ?? '';
  const body = contentType.includes('application/json')
    ? JSON.stringify((await request.json().catch(() => ({}))) as unknown)
    : undefined;

  return authenticatedRequest(path, {
    method,
    ...(body ? { body } : {}),
  });
}

export function POST(request: Request, context: Context) {
  return mutation(request, context, 'POST');
}

export function PATCH(request: Request, context: Context) {
  return mutation(request, context, 'PATCH');
}
