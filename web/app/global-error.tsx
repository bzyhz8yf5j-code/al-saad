'use client';

import { RecoveryPanel } from '@/components/system/recovery-panel';

type Props = Readonly<{
  error: Error & { digest?: string };
  reset: () => void;
}>;

export default function GlobalError({ error, reset }: Props) {
  void error;

  return (
    <html lang="ar" dir="rtl">
      <body style={{ margin: 0, minHeight: '100vh', background: '#071c18', padding: '20px' }}>
        <RecoveryPanel
          eyebrow="السعد · حماية الاستمرارية"
          title="حدث خلل مؤقت في واجهة السعد"
          message="يمكنك المحاولة مرة أخرى بأمان. لا نطلب منك إرسال كلمة المرور أو أي رمز سري لمعالجة هذا الخطأ."
          onRetry={reset}
        />
      </body>
    </html>
  );
}
