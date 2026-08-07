'use client';

interface CsrfResponse {
  token?: string;
}

let cachedToken: string | null = null;

async function token(): Promise<string> {
  if (cachedToken) return cachedToken;
  const response = await fetch('/api/auth/csrf', {
    method: 'GET',
    credentials: 'same-origin',
    cache: 'no-store',
  });
  if (!response.ok) throw new Error('تعذر تهيئة حماية الطلب');
  const body = (await response.json()) as CsrfResponse;
  if (!body.token) throw new Error('رمز حماية الطلب غير متوفر');
  cachedToken = body.token;
  return body.token;
}

export async function csrfFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<Response> {
  const method = (init.method ?? 'GET').toUpperCase();
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    return fetch(input, { ...init, credentials: 'same-origin' });
  }

  const send = async () =>
    fetch(input, {
      ...init,
      credentials: 'same-origin',
      headers: {
        ...init.headers,
        'x-csrf-token': await token(),
      },
    });

  let response = await send();
  if (response.status === 403) {
    cachedToken = null;
    response = await send();
  }
  return response;
}
