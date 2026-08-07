import type { Metadata } from 'next';
import { AuthShell } from '@/components/auth/auth-shell';
import { RegisterForm } from '@/components/auth/register-form';

export const metadata: Metadata = {
  title: 'إنشاء حساب',
};

export default function RegisterPage() {
  return (
    <AuthShell
      title="ابدأ بالسعد"
      description="أنشئ حسابك، ثم انتقل مباشرة إلى قاعة النور لتبدأ بخطوة بسيطة وواضحة."
    >
      <RegisterForm />
    </AuthShell>
  );
}
