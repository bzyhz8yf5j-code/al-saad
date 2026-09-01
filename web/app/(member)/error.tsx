'use client';

import { RecoveryPanel } from '@/components/system/recovery-panel';

type Props = Readonly<{
  error: Error & { digest?: string };
  reset: () => void;
}>;

export default function MemberError({ error, reset }: Props) {
  void error;

  return (
    <RecoveryPanel
      compact
      eyebrow="السعد · استمرارية حسابك"
      title="تعذر تحميل هذه المساحة"
      message="حسابك باقٍ كما هو. أعد المحاولة أو ارجع إلى بيت السعد، ولا تعِد إرسال أي إجراء قبل التأكد من نتيجة المحاولة السابقة."
      onRetry={reset}
      homeHref="/dashboard"
      homeLabel="العودة إلى بيت السعد"
    />
  );
}
