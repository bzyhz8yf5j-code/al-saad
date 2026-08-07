import { accessToken, backendApiUrl, clearAuthCookies } from '@/lib/auth-proxy';
import { requireCsrf } from '@/lib/csrf';

export async function POST(request: Request): Promise<Response> {
  const rejected = await requireCsrf(request);
  if (rejected) return rejected;

  const token = await accessToken();
  if (token) {
    try {
      await fetch(backendApiUrl('/auth/logout'), {
        method: 'POST',
        headers: { authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
    } catch {
      // Local sign-out must still complete if the Backend is temporarily unavailable.
    }
  }

  await clearAuthCookies();
  return Response.json({ signedOut: true });
}
