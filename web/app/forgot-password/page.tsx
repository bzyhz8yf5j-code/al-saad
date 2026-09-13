import type { Metadata } from 'next';
import { AuthShell } from '@/components/auth/auth-shell';
import { PasswordRecoveryForm } from '@/components/auth/password-recovery-form';

export const metadata: Metadata = {
  title: 'استعادة الحساب',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="استعادة حساب السعد"
      description="غيّر كلمة المرور بأمان وأغلق الجلسات القديمة إذا فقدت الوصول إلى حسابك."
    >
      <PasswordRecoveryForm />
    </AuthShell>
  );
}
