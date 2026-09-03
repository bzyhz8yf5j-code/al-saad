'use client';

import type { AuthServiceState } from '@/lib/use-auth-service-status';

interface AuthServiceNoticeProps {
  state: AuthServiceState;
  onRetry: () => Promise<void>;
}

export function AuthServiceNotice({ state, onRetry }: AuthServiceNoticeProps) {
  if (state !== 'unavailable') return null;

  return (
    <div className="form-message form-message--info auth-service-soft-notice" role="status">
      <span>الاتصال بالخدمة متأخر قليلاً. جرّب الدخول الآن، أو أعد فحص الاتصال.</span>
      <button
        className="form-message__retry"
        type="button"
        onClick={() => void onRetry()}
      >
        فحص الاتصال
      </button>
    </div>
  );
}
