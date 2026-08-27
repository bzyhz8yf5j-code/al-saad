'use client';

import type { AuthServiceState } from '@/lib/use-auth-service-status';

interface AuthServiceNoticeProps {
  state: AuthServiceState;
  onRetry: () => Promise<void>;
}

export function AuthServiceNotice({
  state,
  onRetry,
}: AuthServiceNoticeProps) {
  if (state === 'ready') return null;

  if (state === 'checking') {
    return (
      <div className="form-message form-message--info" role="status">
        جارٍ تجهيز خدمة الدخول التجريبية… قد تستغرق نحو دقيقة عند أول فتح.
      </div>
    );
  }

  return (
    <div className="form-message form-message--error" role="alert">
      <span>تعذر الوصول إلى خدمة الدخول حالياً.</span>
      <button
        className="form-message__retry"
        type="button"
        onClick={() => void onRetry()}
      >
        إعادة المحاولة
      </button>
    </div>
  );
}
