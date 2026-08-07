import { accessToken, clearAuthCookies } from '@/lib/auth-proxy';

export async function POST(): Promise<Response> {
  const token = await accessToken();
  const base = (process.env.AL_SAAD_API_URL ?? 'http://127.0.0.1:3000/api/v1').replace(/\/$/, '');

  if (token) {
    try {
      await fetch(`${base}/auth/logout`, {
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
