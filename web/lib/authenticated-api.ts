import { accessToken } from '@/lib/auth-proxy';

function apiUrl(path: string): string {
  const base = process.env.AL_SAAD_API_URL ?? 'http://127.0.0.1:3000/api/v1';
  return `${base.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function safeMessage(value: unknown): string {
  if (!value || typeof value !== 'object') return 'تعذر إكمال الطلب حالياً';
  const message = (value as { message?: unknown }).message;
  if (Array.isArray(message)) {
    return message.filter((item): item is string => typeof item === 'string').join('، ');
  }
  return typeof message === 'string' ? message : 'تعذر إكمال الطلب حالياً';
}

function unwrapData(value: unknown): unknown {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  return Object.prototype.hasOwnProperty.call(value, 'data')
    ? (value as { data: unknown }).data
    : value;
}

export async function authenticatedRequest(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const token = await accessToken();
  if (!token) {
    return Response.json({ message: 'انتهت جلسة الدخول' }, { status: 401 });
  }

  try {
    const response = await fetch(apiUrl(path), {
      ...init,
      headers: {
        authorization: `Bearer ${token}`,
        ...(init.body ? { 'content-type': 'application/json' } : {}),
        ...init.headers,
      },
      cache: 'no-store',
    });
    const data = await readJson(response);
    if (!response.ok) {
      return Response.json({ message: safeMessage(data) }, { status: response.status });
    }
    return data === null
      ? new Response(null, { status: response.status })
      : Response.json(data, { status: response.status });
  } catch {
    return Response.json(
      { message: 'خدمة الحساب غير متاحة مؤقتاً' },
      { status: 503 },
    );
  }
}

export async function authenticatedJson<T>(path: string): Promise<T | null> {
  const response = await authenticatedRequest(path);
  if (!response.ok) return null;
  return unwrapData(await response.json()) as T;
}
