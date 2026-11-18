import {
  accessToken,
  backendApiUrl,
  readJson,
  refreshAccessToken,
  unwrapData,
} from '@/lib/auth-proxy';

function safeMessage(value: unknown): string {
  if (!value || typeof value !== 'object') return 'تعذر إكمال الطلب حالياً';
  const direct = (value as { message?: unknown }).message;
  const nested = (value as { error?: { message?: unknown } }).error?.message;
  const message = direct ?? nested;
  if (Array.isArray(message)) {
    return message.filter((item): item is string => typeof item === 'string').join('، ');
  }
  return typeof message === 'string' ? message : 'تعذر إكمال الطلب حالياً';
}

function requestHeaders(token: string, init: RequestInit): HeadersInit {
  const formData = typeof FormData !== 'undefined' && init.body instanceof FormData;
  return {
    authorization: `Bearer ${token}`,
    ...(init.body && !formData ? { 'content-type': 'application/json' } : {}),
    ...init.headers,
  };
}

async function upstreamRequest(
  path: string,
  token: string,
  init: RequestInit,
): Promise<Response> {
  return fetch(backendApiUrl(path), {
    ...init,
    headers: requestHeaders(token, init),
    cache: 'no-store',
  });
}

export async function authenticatedRawRequest(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  let token = await accessToken();
  if (!token) {
    return Response.json({ message: 'انتهت جلسة الدخول' }, { status: 401 });
  }

  try {
    let response = await upstreamRequest(path, token, init);
    if (response.status === 401) {
      token = await refreshAccessToken();
      if (!token) {
        return Response.json({ message: 'انتهت جلسة الدخول' }, { status: 401 });
      }
      response = await upstreamRequest(path, token, init);
    }
    return response;
  } catch {
    return Response.json(
      { message: 'خدمة الحساب غير متاحة مؤقتاً' },
      { status: 503 },
    );
  }
}

export async function authenticatedRequest(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const response = await authenticatedRawRequest(path, init);
  const data = await readJson(response);
  if (!response.ok) {
    return Response.json(
      { message: safeMessage(data) },
      { status: response.status },
    );
  }
  return data === null
    ? new Response(null, { status: response.status })
    : Response.json(data, { status: response.status });
}

export async function authenticatedJson<T>(path: string): Promise<T | null> {
  // Server components consume the upstream value directly, without a second JSON encode/decode.
  const response = await authenticatedRawRequest(path);
  if (!response.ok) return null;
  return unwrapData(await readJson(response)) as T | null;
}
