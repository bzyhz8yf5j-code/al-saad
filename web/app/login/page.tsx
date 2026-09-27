import type { Metadata } from 'next';
import { AuthShell } from '@/components/auth/auth-shell';
import { LoginForm } from '@/components/auth/login-form';

export const metadata: Metadata = {
  title: 'تسجيل الدخول',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function LoginPage() {
  return (
    <AuthShell
      title="أهلاً بعودتك"
      description="سجّل الدخول للوصول مباشرة إلى الرئيسية وإعداداتك ومساحات السعد."
    >
      <LoginForm />
    </AuthShell>
  );
}
