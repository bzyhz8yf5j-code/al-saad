import { backendApiUrl } from '@/lib/auth-proxy';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const response = await fetch(backendApiUrl('/health/ready'), {
      headers: { accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(20_000),
    });

    if (!response.ok) {
      return Response.json(
        { ready: false, message: 'خدمة الدخول لم تجهز بعد' },
        { status: 503, headers: { 'retry-after': '5' } },
      );
    }

    return Response.json({ ready: true });
  } catch {
    return Response.json(
      {
        ready: false,
        message: 'خدمة الدخول تستيقظ الآن؛ سيعاد الفحص تلقائياً',
      },
      { status: 503, headers: { 'retry-after': '5' } },
    );
  }
}
