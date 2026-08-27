import { backendApiUrl } from '@/lib/auth-proxy';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const response = await fetch(backendApiUrl('/health'), {
      headers: { accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(65_000),
    });

    if (!response.ok) {
      return Response.json(
        { ready: false, message: 'خدمة الدخول لم تجهز بعد' },
        { status: 503 },
      );
    }

    return Response.json({ ready: true });
  } catch {
    return Response.json(
      {
        ready: false,
        message: 'خدمة الدخول تستيقظ الآن؛ انتظر قليلاً ثم أعد المحاولة',
      },
      { status: 503 },
    );
  }
}
