import { backendApiUrl, readJson, unwrapData } from '@/lib/auth-proxy';
import { requireCsrf } from '@/lib/csrf';

function localizedMessage(value: unknown): string {
  const message = value && typeof value === 'object'
    ? (value as { message?: unknown }).message
    : null;
  if (message === 'Too many OTP requests') return 'طلبات كثيرة؛ انتظر قليلاً ثم حاول مرة ثانية.';
  if (message === 'SMS delivery is not configured') return 'استعادة الحساب برقم الهاتف غير متاحة مؤقتاً. استخدم البريد إن كان مرتبطاً بالحساب.';
  if (message === 'SMS provider rejected the message') return 'تعذر إرسال رمز الاستعادة للهاتف حالياً. حاول لاحقاً.';
  if (typeof message === 'string' && message) return message;
  return 'تعذر إرسال رمز الاستعادة حالياً.';
}

export async function POST(request: Request): Promise<Response> {
  const rejected = await requireCsrf(request);
  if (rejected) return rejected;

  const body = (await request.json()) as unknown;
  let upstream: Response;
  try {
    upstream = await fetch(backendApiUrl('/otp/password/request'), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
    });
  } catch {
    return Response.json({ message: 'خدمة الاستعادة غير متاحة مؤقتاً.' }, { status: 503 });
  }

  const raw = await readJson(upstream);
  if (!upstream.ok) {
    return Response.json({ message: localizedMessage(unwrapData(raw)) }, { status: upstream.status });
  }
  return Response.json(unwrapData(raw));
}
