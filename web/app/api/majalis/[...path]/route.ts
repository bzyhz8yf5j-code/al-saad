import { authenticatedRequest } from '@/lib/authenticated-api';
import { requireCsrf } from '@/lib/csrf';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ path: string[] }> };

const GROUP_ID = /^grp_[0-9a-f]{16}$/i;
const INVITATION_ID = /^inv_[0-9a-f]{16}$/i;
const MEMBER_ID = /^[a-z]{3}_[0-9a-f]{16}$/i;

async function target(
  request: Request,
  context: Context,
  method: string,
): Promise<string | null> {
  const { path } = await context.params;

  if (method === 'GET' && path?.length === 1 && path[0] === 'groups') {
    return '/groups';
  }
  if (
    method === 'GET' &&
    path?.length === 2 &&
    path[0] === 'groups' &&
    GROUP_ID.test(path[1])
  ) {
    return '/groups/' + encodeURIComponent(path[1]);
  }
  if (
    method === 'GET' &&
    path?.length === 1 &&
    path[0] === 'invitations'
  ) {
    return '/group-invitations';
  }
  if (
    method === 'GET' &&
    path?.length === 2 &&
    path[0] === 'members' &&
    path[1] === 'search'
  ) {
    const query = new URL(request.url).searchParams.get('q')?.trim() ?? '';
    if (query.length < 2 || query.length > 80) return null;
    return '/members/search?q=' + encodeURIComponent(query) + '&limit=30';
  }
  if (method === 'POST' && path?.length === 1 && path[0] === 'groups') {
    return '/groups';
  }
  if (
    method === 'POST' &&
    path?.length === 3 &&
    path[0] === 'invitations' &&
    INVITATION_ID.test(path[1]) &&
    ['accept', 'decline'].includes(path[2])
  ) {
    return (
      '/group-invitations/' +
      encodeURIComponent(path[1]) +
      '/' +
      encodeURIComponent(path[2])
    );
  }
  if (
    method === 'POST' &&
    path?.length === 4 &&
    path[0] === 'groups' &&
    GROUP_ID.test(path[1]) &&
    path[2] === 'invitations' &&
    MEMBER_ID.test(path[3])
  ) {
    return (
      '/groups/' +
      encodeURIComponent(path[1]) +
      '/invitations/' +
      encodeURIComponent(path[3])
    );
  }
  return null;
}

export async function GET(request: Request, context: Context): Promise<Response> {
  const path = await target(request, context, 'GET');
  return path
    ? authenticatedRequest(path)
    : Response.json({ message: 'المسار غير متاح' }, { status: 404 });
}

export async function POST(request: Request, context: Context): Promise<Response> {
  const rejected = await requireCsrf(request);
  if (rejected) return rejected;

  const path = await target(request, context, 'POST');
  if (!path) {
    return Response.json({ message: 'المسار غير متاح' }, { status: 404 });
  }

  const contentType = request.headers.get('content-type') ?? '';
  const body = contentType.includes('application/json')
    ? JSON.stringify((await request.json()) as unknown)
    : undefined;

  return authenticatedRequest(path, {
    method: 'POST',
    ...(body ? { body } : {}),
  });
}
