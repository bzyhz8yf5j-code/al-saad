import { accessToken, backendApiUrl, refreshAccessToken } from '@/lib/auth-proxy';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ publicId: string }> };

async function loadAvatar(publicId: string, token: string): Promise<Response> {
  return fetch(backendApiUrl(`/members/${encodeURIComponent(publicId)}/avatar`), {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
}

export async function GET(_request: Request, context: Context): Promise<Response> {
  const { publicId } = await context.params;
  if (!/^[A-Za-z0-9_-]{3,30}$/.test(publicId)) {
    return new Response(null, { status: 404 });
  }

  let token = await accessToken();
  if (!token) return new Response(null, { status: 401 });

  try {
    let upstream = await loadAvatar(publicId, token);
    if (upstream.status === 401) {
      token = await refreshAccessToken();
      if (!token) return new Response(null, { status: 401 });
      upstream = await loadAvatar(publicId, token);
    }
    if (!upstream.ok || !upstream.body) {
      return new Response(null, { status: upstream.status });
    }

    const headers = new Headers();
    const contentType = upstream.headers.get('content-type');
    if (contentType) headers.set('content-type', contentType);
    headers.set('cache-control', 'private, max-age=300');
    return new Response(upstream.body, { status: 200, headers });
  } catch {
    return new Response(null, { status: 503 });
  }
}
