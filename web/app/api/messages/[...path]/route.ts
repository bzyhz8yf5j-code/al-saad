import {
  authenticatedRawRequest,
  authenticatedRequest,
} from '@/lib/authenticated-api';
import { requireCsrf } from '@/lib/csrf';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ path: string[] }> };

const MEMBER_ID = /^usr_[0-9a-f]{16}$/i;
const CONVERSATION_ID = /^conv_[0-9a-f]{15}$/i;
const MESSAGE_ID = /^msg_[0-9a-f]{16}$/i;

function safeLimit(value: string | null, fallback: number, max: number): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) return fallback;
  return Math.min(parsed, max);
}

async function target(request: Request, context: Context, method: string): Promise<string | null> {
  const { path } = await context.params;
  const url = new URL(request.url);

  if (method === 'GET' && path?.length === 1 && path[0] === 'conversations') {
    const limit = safeLimit(url.searchParams.get('limit'), 30, 50);
    const cursor = url.searchParams.get('cursor')?.trim();
    return `/conversations?limit=${limit}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`;
  }

  if (
    method === 'GET' &&
    path?.length === 3 &&
    path[0] === 'conversations' &&
    CONVERSATION_ID.test(path[1]) &&
    path[2] === 'messages'
  ) {
    const limit = safeLimit(url.searchParams.get('limit'), 50, 50);
    const cursor = url.searchParams.get('cursor')?.trim();
    return `/conversations/${encodeURIComponent(path[1])}/messages?limit=${limit}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`;
  }

  if (
    method === 'GET' &&
    path?.length === 3 &&
    path[0] === 'conversations' &&
    CONVERSATION_ID.test(path[1]) &&
    path[2] === 'presence'
  ) {
    return `/conversations/${encodeURIComponent(path[1])}/presence`;
  }

  if (
    method === 'GET' &&
    path?.length === 5 &&
    path[0] === 'conversations' &&
    CONVERSATION_ID.test(path[1]) &&
    path[2] === 'messages' &&
    MESSAGE_ID.test(path[3]) &&
    path[4] === 'audio'
  ) {
    return `/conversations/${encodeURIComponent(path[1])}/messages/${encodeURIComponent(path[3])}/audio`;
  }

  if (method === 'GET' && path?.length === 2 && path[0] === 'members' && path[1] === 'search') {
    const query = url.searchParams.get('q')?.trim() ?? '';
    if (query.length < 2 || query.length > 80) return null;
    return `/members/search?q=${encodeURIComponent(query)}&limit=30`;
  }

  if (
    method === 'POST' &&
    path?.length === 3 &&
    path[0] === 'conversations' &&
    path[1] === 'direct' &&
    MEMBER_ID.test(path[2])
  ) {
    return `/conversations/direct/${encodeURIComponent(path[2])}`;
  }

  if (
    method === 'POST' &&
    path?.length === 3 &&
    path[0] === 'conversations' &&
    CONVERSATION_ID.test(path[1]) &&
    path[2] === 'messages'
  ) {
    return `/conversations/${encodeURIComponent(path[1])}/messages`;
  }

  if (
    method === 'POST' &&
    path?.length === 3 &&
    path[0] === 'conversations' &&
    CONVERSATION_ID.test(path[1]) &&
    path[2] === 'voice'
  ) {
    return `/conversations/${encodeURIComponent(path[1])}/voice`;
  }

  if (
    method === 'PATCH' &&
    path?.length === 3 &&
    path[0] === 'conversations' &&
    CONVERSATION_ID.test(path[1]) &&
    path[2] === 'read'
  ) {
    return `/conversations/${encodeURIComponent(path[1])}/read`;
  }

  if (
    method === 'PATCH' &&
    path?.length === 2 &&
    path[0] === 'presence' &&
    path[1] === 'heartbeat'
  ) {
    return '/conversations/presence/heartbeat';
  }

  return null;
}

export async function GET(request: Request, context: Context): Promise<Response> {
  const path = await target(request, context, 'GET');
  if (!path) return Response.json({ message: 'تعذر فتح المحادثة المطلوبة' }, { status: 404 });
  if (path.endsWith('/audio')) return authenticatedRawRequest(path);
  return authenticatedRequest(path);
}

export async function POST(request: Request, context: Context): Promise<Response> {
  const rejected = await requireCsrf(request);
  if (rejected) return rejected;
  const path = await target(request, context, 'POST');
  if (!path) return Response.json({ message: 'تعذر إكمال طلب المحادثة' }, { status: 404 });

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
  if (!path) return Response.json({ message: 'تعذر تحديث المحادثة' }, { status: 404 });
  return authenticatedRequest(path, { method: 'PATCH' });
}
