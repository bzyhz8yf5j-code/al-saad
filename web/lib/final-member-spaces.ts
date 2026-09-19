import type { Route } from 'next';

export type MemberSpaceLink = {
  title: string;
  description: string;
  href: Route;
  icon: string;
  category: 'قرآن' | 'يومي' | 'دعاء' | 'مجتمع' | 'أثر';
};

export type DailyPause = {
  title: string;
  prompt: string;
  followUp: string;
  href: Route;
  action: string;
};

export const DAILY_PAUSES: readonly DailyPause[] = [
  {
    title: 'دقيقة للنية',
    prompt: 'اختر عملاً واحداً تريد أن تؤديه اليوم بهدوء وإتقان، ولا تشتت نفسك بكثرة البدايات.',
    followUp: 'بعدها ارجع إلى نور اليوم وخذ خطوة واحدة فقط.',
    href: '/today',
    action: 'افتح نور اليوم',
  },
  {
    title: 'وقفة مع القراءة',
    prompt: 'لا تجعل كثرة الصفحات هدفاً بحد ذاتها؛ افتح موضعك المحفوظ واقرأ ما يتيسر لك بتركيز.',
    followUp: 'المصحف يحفظ آخر موضع حتى تكمل من حيث توقفت.',
    href: '/quran',
    action: 'أكمل من المصحف',
  },
  {
    title: 'خفّف ازدحام يومك',
    prompt: 'إذا كان يومك مزدحماً، اختر ورداً صغيراً تستطيع الاستمرار عليه بدل أن تتركه كله.',
    followUp: 'ورد اليوم مصمم ليبقى واضحاً حتى في الأيام القصيرة.',
    href: '/wird',
    action: 'افتح ورد اليوم',
  },
  {
    title: 'دعوة بهدوء',
    prompt: 'تذكر شخصاً تحب له الخير، ثم خصص له دعوة هادئة بعيداً عن الاستعراض أو الإلزام.',
    followUp: 'يمكنك استخدام صندوق الدعاء بصورة خاصة أو عامة بحسب اختيارك.',
    href: '/dua-box',
    action: 'اذهب إلى صندوق الدعاء',
  },
  {
    title: 'أثر قريب منك',
    prompt: 'قد تكون الخطوة النافعة اليوم بسيطة: تثبيت موقع مسجد تعرفه أو تأكيد موقع أضافه عضو آخر.',
    followUp: 'أثر المكان لا يحفظ سجل موقع شخصي لك؛ الموقع يستخدم عند طلبك فقط.',
    href: '/nearby',
    action: 'افتح قريب منك',
  },
  {
    title: 'استمرار بلا منافسة',
    prompt: 'قارن تقدمك بنفسك لا بالآخرين، وانظر إلى ما استمر معك بدل أن تنشغل بالأرقام وحدها.',
    followUp: 'شجرة السعد تعرض رحلة تقدمك الشخصية من دون ترتيب بين الأعضاء.',
    href: '/saad-tree',
    action: 'شاهد شجرة السعد',
  },
  {
    title: 'فكرة صغيرة',
    prompt: 'إذا لاحظت شيئاً يمكن أن يجعل السعد أبسط أو أنفع، اكتب الفكرة بوضوح قبل أن تنساها.',
    followUp: 'بذرة السعد تستقبل الفكرة وتتيح لك متابعة حالة مراجعتها.',
    href: '/seed',
    action: 'أضف بذرة',
  },
] as const;

export const SAAD_LIBRARY_LINKS: readonly MemberSpaceLink[] = [
  { title: 'القرآن الكريم', description: 'المصحف الكامل والآيات وحفظ موضع القراءة.', href: '/quran', icon: 'quran', category: 'قرآن' },
  { title: 'ورد اليوم', description: 'خطوة قرآنية يومية خفيفة مع تقدم محفوظ.', href: '/wird', icon: 'wird', category: 'قرآن' },
  { title: 'ختمة السعد', description: 'ختمة فردية مرتبطة بالورد ونسبة الإنجاز.', href: '/khatma', icon: 'khatma', category: 'قرآن' },
  { title: 'آية رافقتني', description: 'العودة إلى الآيات المحفوظة والقريبة من القلب.', href: '/verse', icon: 'verse', category: 'قرآن' },
  { title: 'نور اليوم', description: 'نافذة اليوم التي تجمع الفجر والنية والذكر والورد.', href: '/today', icon: 'today', category: 'يومي' },
  { title: 'محراب السعد', description: 'مواقيت الصلاة والقبلة وإعدادات التنبيه.', href: '/mihrab', icon: 'mihrab', category: 'يومي' },
  { title: 'وقفة السعد', description: 'وقفة يومية قصيرة تعيدك إلى مسار هادئ وواضح.', href: '/pause', icon: 'pause', category: 'يومي' },
  { title: 'رحمات السعد', description: 'بوابة واحدة للدعاء العام والخاص و«نور باقٍ».', href: '/rahmat', icon: 'rahmat', category: 'دعاء' },
  { title: 'مجالس السعد', description: 'مجالس خاصة ودعوات آمنة وقائمة أعضاء.', href: '/majalis', icon: 'majalis', category: 'مجتمع' },
  { title: 'سعد الأسرة', description: 'مساحة الأسرة والورد المشترك والتنبيهات.', href: '/family', icon: 'family', category: 'مجتمع' },
  { title: 'مجتمع السعد', description: 'المجموعات والحالات والدعوات والانضمام.', href: '/community', icon: 'community', category: 'مجتمع' },
  { title: 'قريب منك', description: 'المساجد القريبة والخريطة والتأكيد المجتمعي.', href: '/nearby', icon: 'nearby', category: 'مجتمع' },
  { title: 'بطاقة السعد', description: 'ملخص مرئي لتقدم العضو وأثره.', href: '/saad-card', icon: 'saad-card', category: 'أثر' },
  { title: 'شجرة السعد', description: 'مراحل نمو بصرية مرتبطة بتقدمك الحقيقي.', href: '/saad-tree', icon: 'saad-tree', category: 'أثر' },
  { title: 'لوحة الإنجازات', description: 'إنجازاتك المفتوحة وقيد التقدم بلا منافسة.', href: '/achievements', icon: 'achievements', category: 'أثر' },
  { title: 'تقرير أثر السعد', description: 'ملخص شخصي خاص لا ينشر تلقائياً.', href: '/impact-report', icon: 'impact-report', category: 'أثر' },
  { title: 'بذرة السعد', description: 'إرسال فكرة نافعة ومتابعة حالة مراجعتها.', href: '/seed', icon: 'seed', category: 'أثر' },
] as const;

export const DAR_LINKS: readonly MemberSpaceLink[] = [
  { title: 'القرآن الكريم', description: 'المصحف الكامل والآيات وحفظ موضع القراءة.', href: '/quran', icon: 'quran', category: 'قرآن' },
  { title: 'نور اليوم', description: 'نافذة اليوم التي تجمع الفجر والنية والذكر والورد.', href: '/today', icon: 'today', category: 'يومي' },
  { title: 'مجالس السعد', description: 'مجالس خاصة ودعوات آمنة وقائمة أعضاء.', href: '/majalis', icon: 'majalis', category: 'مجتمع' },
  { title: 'مجتمع السعد', description: 'المجموعات والحالات والدعوات والانضمام.', href: '/community', icon: 'community', category: 'مجتمع' },
  { title: 'مكتبة السعد', description: 'فهرس موحد للوصول السريع إلى مساحات السعد الفعلية.', href: '/library', icon: 'library', category: 'أثر' },
] as const;

export const RAHMAT_LINKS: readonly MemberSpaceLink[] = [
  { title: 'الدعاء', description: 'سحابة الدعاء وإضافة طلب جديد ودعواتك في مكان واحد.', href: '/dua-box', icon: 'dua-box', category: 'دعاء' },
  { title: 'نور باقٍ', description: 'صفحات ذكرى للمتوفين والدعاء وقراءة الفاتحة.', href: '/lasting-light', icon: 'lasting-light', category: 'دعاء' },
] as const;

export function getDailyPause(date = new Date()): DailyPause {
  const day = Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86_400_000);
  return DAILY_PAUSES[Math.abs(day) % DAILY_PAUSES.length];
}
