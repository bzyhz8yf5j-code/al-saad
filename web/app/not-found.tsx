import { RecoveryPanel } from '@/components/system/recovery-panel';

export default function NotFound() {
  return (
    <main id="main-content">
      <RecoveryPanel
        eyebrow="السعد · مسار غير موجود"
        title="الصفحة غير موجودة"
        message="قد يكون الرابط قديماً أو تغير مكانه. ارجع إلى السعد وتابع من المساحات المعتمدة بدون فقدان حسابك أو إعداداتك."
      />
    </main>
  );
}
