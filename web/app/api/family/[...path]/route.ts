import { authenticatedRequest } from '@/lib/authenticated-api';
import { requireCsrf } from '@/lib/csrf';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ path: string[] }> };

const FAMILY_ID = /^fam_[0-9a-f]{16}$/i;
const INVITATION_ID = /^fin_[0-9a-f]{16}$/i;
const WIRD_ID = /^fwd_[0-9a-f]{16}$/i;
const MEMBER_ID = /^usr_[0-9a-f]{16}$/i;

async function target(
  request: Request,
  context: Context,
  method: string,
): Promise<string | null> {
  const { path } = await context.params;

  if (method === 'GET' && path?.length === 1 && path[0] === 'families') {
    return '/families';
  }
  if (method === 'GET' && path?.length === 1 && path[0] === 'invitations') {
    return '/families/invitations';
  }
  if (
    method === 'GET' &&
    path?.length === 2 &&
    path[0] === 'members' &&
    path[1] === 'search'
  ) {
    const query = new URL(request.url).searchParams.get('q')?.trim() ?? '';
    if (query.length < 2 || query.length > 80) return null;
    return '/members/search?q=' + encodeURIComponent(query) + '&limit=20';
  }
  if (
    method === 'GET' &&
    path?.length === 2 &&
    path[0] === 'families' &&
    FAMILY_ID.test(path[1])
  ) {
    return '/families/' + encodeURIComponent(path[1]);
  }
  if (method === 'POST' && path?.length === 1 && path[0] === 'families') {
    return '/families';
  }
  if (
    method === 'POST' &&
    path?.length === 4 &&
    path[0] === 'families' &&
    FAMILY_ID.test(path[1]) &&
    path[2] === 'invitations' &&
    MEMBER_ID.test(path[3])
  ) {
    return (
      '/families/' +
      encodeURIComponent(path[1]) +
      '/invitations/' +
      encodeURIComponent(path[3])
    );
  }
  if (
    method === 'POST' &&
    path?.length === 3 &&
    path[0] === 'invitations' &&
    INVITATION_ID.test(path[1]) &&
    ['accept', 'decline'].includes(path[2])
  ) {
    return (
      '/families/invitations/' +
      encodeURIComponent(path[1]) +
      '/' +
      encodeURIComponent(path[2])
    );
  }
  if (
    method === 'POST' &&
    path?.length === 5 &&
    path[0] === 'families' &&
    FAMILY_ID.test(path[1]) &&
    path[2] === 'wird' &&
    WIRD_ID.test(path[3]) &&
    path[4] === 'complete'
  ) {
    return (
      '/families/' +
      encodeURIComponent(path[1]) +
      '/wird/' +
      encodeURIComponent(path[3]) +
      '/complete'
    );
  }
  if (
    method === 'PATCH' &&
    path?.length === 4 &&
    path[0] === 'families' &&
    FAMILY_ID.test(path[1]) &&
    path[2] === 'wird' &&
    path[3] === 'today'
  ) {
    return '/families/' + encodeURIComponent(path[1]) + '/wird/today';
  }
  if (
    method === 'PATCH' &&
    path?.length === 3 &&
    path[0] === 'families' &&
    FAMILY_ID.test(path[1]) &&
    path[2] === 'reminder'
  ) {
    return '/families/' + encodeURIComponent(path[1]) + '/reminder';
  }
  return null;
}

export async function GET(request: Request, context: Context): Promise<Response> {
  const path = await target(request, context, 'GET');
  if (!path) {
    return Response.json({ message: 'المسار غير متاح' }, { status: 404 });
  }
  return authenticatedRequest(path);
}

async function mutation(
  request: Request,
  context: Context,
  method: 'POST' | 'PATCH',
): Promise<Response> {
  const rejected = await requireCsrf(request);
  if (rejected) return rejected;

  const path = await target(request, context, method);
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
