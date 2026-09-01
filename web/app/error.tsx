'use client';

import { RecoveryPanel } from '@/components/system/recovery-panel';

type Props = Readonly<{
  error: Error & { digest?: string };
  reset: () => void;
}>;

export default function Error({ error, reset }: Props) {
  void error;

  return (
    <main id="main-content">
      <RecoveryPanel
        title="تعذر فتح هذه المساحة الآن"
        message="حافظنا على الجلسة كما هي. جرّب إعادة المحاولة، وإذا كان الاتصال ضعيفاً انتظر رجوع الشبكة من دون إعادة إدخال بياناتك."
        onRetry={reset}
      />
    </main>
  );
}
