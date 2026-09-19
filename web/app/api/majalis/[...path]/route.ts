import {
  authenticatedRawRequest,
  authenticatedRequest,
} from '@/lib/authenticated-api';
import { requireCsrf } from '@/lib/csrf';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ path: string[] }> };

const GROUP_ID = /^grp_[0-9a-f]{16}$/i;
const INVITATION_ID = /^inv_[0-9a-f]{16}$/i;
const RECITATION_ID = /^rec_[0-9a-f]{16}$/i;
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
    path[1] === 'discover'
  ) {
    return '/groups/discover';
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
    path?.length === 3 &&
    path[0] === 'groups' &&
    GROUP_ID.test(path[1]) &&
    path[2] === 'live-session'
  ) {
    return '/groups/' + encodeURIComponent(path[1]) + '/live-session';
  }
  if (
    method === 'GET' &&
    path?.length === 4 &&
    path[0] === 'groups' &&
    GROUP_ID.test(path[1]) &&
    path[2] === 'live-session' &&
    path[3] === 'signals'
  ) {
    const after = new URL(request.url).searchParams.get('after');
    return (
      '/groups/' + encodeURIComponent(path[1]) + '/live-session/signals' +
      (after ? '?after=' + encodeURIComponent(after) : '')
    );
  }
  if (
    method === 'GET' &&
    path?.length === 3 &&
    path[0] === 'groups' &&
    GROUP_ID.test(path[1]) &&
    path[2] === 'recitations'
  ) {
    return '/groups/' + encodeURIComponent(path[1]) + '/recitations';
  }
  if (
    method === 'GET' &&
    path?.length === 5 &&
    path[0] === 'groups' &&
    GROUP_ID.test(path[1]) &&
    path[2] === 'recitations' &&
    RECITATION_ID.test(path[3]) &&
    path[4] === 'audio'
  ) {
    return (
      '/groups/' +
      encodeURIComponent(path[1]) +
      '/recitations/' +
      encodeURIComponent(path[3]) +
      '/audio'
    );
  }
  if (method === 'GET' && path?.length === 1 && path[0] === 'invitations') {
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
  if (
    method === 'DELETE' &&
    path?.length === 2 &&
    path[0] === 'groups' &&
    GROUP_ID.test(path[1])
  ) {
    return '/groups/' + encodeURIComponent(path[1]);
  }
  if (method === 'POST' && path?.length === 1 && path[0] === 'groups') {
    return '/groups';
  }
  if (
    method === 'POST' &&
    path?.length === 3 &&
    path[0] === 'groups' &&
    GROUP_ID.test(path[1]) &&
    path[2] === 'join'
  ) {
    return '/groups/' + encodeURIComponent(path[1]) + '/join';
  }
  if (
    method === 'POST' &&
    path?.length === 4 &&
    path[0] === 'groups' &&
    GROUP_ID.test(path[1]) &&
    path[2] === 'live-session' &&
    ['start', 'join', 'leave', 'end', 'signals'].includes(path[3])
  ) {
    return (
      '/groups/' + encodeURIComponent(path[1]) + '/live-session/' +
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
  if (
    method === 'PATCH' &&
    path?.length === 4 &&
    path[0] === 'groups' &&
    GROUP_ID.test(path[1]) &&
    path[2] === 'members' &&
    MEMBER_ID.test(path[3])
  ) {
    return (
      '/groups/' +
      encodeURIComponent(path[1]) +
      '/members/' +
      encodeURIComponent(path[3])
    );
  }
  if (
    method === 'PATCH' &&
    path?.length === 4 &&
    path[0] === 'groups' &&
    GROUP_ID.test(path[1]) &&
    path[2] === 'recitations' &&
    RECITATION_ID.test(path[3])
  ) {
    return (
      '/groups/' +
      encodeURIComponent(path[1]) +
      '/recitations/' +
      encodeURIComponent(path[3])
    );
  }
  return null;
}

export async function GET(request: Request, context: Context): Promise<Response> {
  const path = await target(request, context, 'GET');
  if (!path) {
    return Response.json({ message: 'المسار غير متاح' }, { status: 404 });
  }
  if (path.endsWith('/audio')) {
    return authenticatedRawRequest(path);
  }
  return authenticatedRequest(path);
}

export async function POST(request: Request, context: Context): Promise<Response> {
  const rejected = await requireCsrf(request);
  if (rejected) return rejected;

  const path = await target(request, context, 'POST');
  if (!path) {
    return Response.json({ message: 'المسار غير متاح' }, { status: 404 });
  }

  const contentType = request.headers.get('content-type') ?? '';
  if (contentType.includes('multipart/form-data')) {
    const form = await request.formData();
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

export async function PATCH(request: Request, context: Context): Promise<Response> {
  const rejected = await requireCsrf(request);
  if (rejected) return rejected;

  const path = await target(request, context, 'PATCH');
  if (!path) {
    return Response.json({ message: 'المسار غير متاح' }, { status: 404 });
  }

  return authenticatedRequest(path, {
    method: 'PATCH',
    body: JSON.stringify((await request.json()) as unknown),
  });
}


export async function DELETE(request: Request, context: Context): Promise<Response> {
  const rejected = await requireCsrf(request);
  if (rejected) return rejected;

  const path = await target(request, context, 'DELETE');
  if (!path) {
    return Response.json({ message: 'المسار غير متاح' }, { status: 404 });
  }

  return authenticatedRequest(path, { method: 'DELETE' });
}
