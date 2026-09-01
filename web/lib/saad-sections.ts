import type { Route } from 'next';

export type SaadSection = {
  slug: string;
  title: string;
  kicker: string;
  icon: string;
  description: string;
  features: readonly string[];
  status?: 'متاح الآن' | 'هيكل النسخة الأولى';
};

export type SaadSectionGroup = {
  id: string;
  title: string;
  description: string;
  sections: readonly SaadSection[];
};

export const saadSectionGroups: readonly SaadSectionGroup[] = [
  {
    id: 'worship',
    title: 'العبادة والقرآن',
    description: 'مسارات يومية هادئة للقراءة والذكر والصلاة.',
    sections: [
      {
        slug: 'quran',
        title: 'القرآن الكريم',
        kicker: 'المصحف الهادئ',
        icon: '۞',
        description: 'قراءة ومتابعة وحفظ واستماع من مصدر قرآني موثّق.',
        features: ['متابعة القراءة', 'التفسير', 'الحفظ', 'الاستماع'],
        status: 'متاح الآن',
      },
      {
        slug: 'wird',
        title: 'ورد اليوم',
        kicker: 'خطوتك اليومية',
        icon: '◌',
        description: 'ورد قرآني يومي بسيط يناسب وقت العضو وتقدمه.',
        features: ['ورد مقترح', 'تقدم محفوظ', 'مشاركة الإنجاز'],
        status: 'متاح الآن',
      },
      {
        slug: 'khatma',
        title: 'ختمة السعد',
        kicker: 'رحلة جماعية',
        icon: '◎',
        description: 'ختمة فردية مرتبطة بورد اليوم مع حفظ الموضع ونسبة الإنجاز.',
        features: ['إنشاء ختمة', 'متابعة التقدم', 'إيقاف واستئناف'],
        status: 'متاح الآن',
      },
      {
        slug: 'verse',
        title: 'آية رافقتني',
        kicker: 'أثر آية',
        icon: '❖',
        description: 'حفظ الآيات القريبة من القلب والعودة إليها ومشاركتها.',
        features: ['حفظ آية', 'ملاحظة خاصة', 'بحث ومشاركة'],
        status: 'متاح الآن',
      },
      {
        slug: 'mihrab',
        title: 'محراب السعد',
        kicker: 'الصلاة والمواقيت',
        icon: '☾',
        description: 'مواقيت الصلاة والمنبّهات المستقلة بحسب المدينة أو الموقع.',
        features: ['المواقيت', 'الصلاة القادمة', 'إعدادات التنبيه'],
        status: 'متاح الآن',
      },
      {
        slug: 'fajr',
        title: 'فجر السعد',
        kicker: 'بداية مباركة',
        icon: '☼',
        description: 'تجربة صباحية داخل نور اليوم تجمع موعد الفجر والذكر والورد.',
        features: ['موعد الفجر', 'ذكر الصباح', 'ورد القرآن'],
        status: 'متاح الآن',
      },
      {
        slug: 'pause',
        title: 'وقفة السعد',
        kicker: 'وقفة قصيرة',
        icon: '✦',
        description: 'وقفة يومية قصيرة تعيد العضو إلى خطوة واضحة وهادئة داخل السعد.',
        features: ['وقفة اليوم', 'انتقال لخدمة', 'مشاركة'],
        status: 'متاح الآن',
      },
      {
        slug: 'today',
        title: 'نور اليوم',
        kicker: 'نافذة يومك',
        icon: '▣',
        description: 'نافذة خاصة تجمع فجر السعد والذكر والنية وورد القرآن.',
        features: ['فجر السعد', 'نية اليوم', 'خطوات هادئة'],
        status: 'متاح الآن',
      },
    ],
  },
  {
    id: 'mercy',
    title: 'الدعاء والرحمة',
    description: 'مساحات للدعاء والذكرى الطيبة مع الخصوصية والإشراف.',
    sections: [
      {
        slug: 'dua-box',
        title: 'صندوق الدعاء',
        kicker: 'ادعُ وشارك',
        icon: '♡',
        description: 'نشر طلب دعاء أو الاحتفاظ به بصورة خاصة وآمنة.',
        features: ['إضافة دعاء', 'دعاء عام', 'دعاء خاص'],
        status: 'متاح الآن',
      },
      {
        slug: 'dua-cloud',
        title: 'سحابة الدعاء',
        kicker: 'دعوات المجتمع',
        icon: '☁',
        description: 'عرض طلبات الدعاء الخفيفة والتفاعل معها دون تعقيد.',
        features: ['ادعُ له', 'حفظ', 'إبلاغ'],
        status: 'متاح الآن',
      },
      {
        slug: 'lasting-light',
        title: 'نور باقٍ',
        kicker: 'دعاء للميت',
        icon: '✧',
        description: 'صفحات ذكرى للمتوفين تشجّع على الدعاء وقراءة الفاتحة.',
        features: ['إضافة ذكرى', 'قراءة الفاتحة', 'مشاركة الصفحة'],
        status: 'متاح الآن',
      },
      {
        slug: 'rahmat',
        title: 'رحمات السعد',
        kicker: 'أثر من الرحمة',
        icon: '❀',
        description: 'بوابة موحدة لمساحات الدعاء والذكرى الموجودة فعلياً في السعد.',
        features: ['صندوق الدعاء', 'سحابة الدعاء', 'نور باقٍ'],
        status: 'متاح الآن',
      },
    ],
  },
  {
    id: 'community',
    title: 'المجتمع والمكان',
    description: 'صحبة نافعة ومجالس آمنة وخدمات قريبة من العضو.',
    sections: [
      {
        slug: 'dar',
        title: 'دار السعد',
        kicker: 'بيت المحتوى',
        icon: '⌂',
        description: 'بوابة مرتبة إلى القرآن ونور اليوم والمجالس والمجتمع والمكتبة.',
        features: ['القرآن', 'نور اليوم', 'المجالس والمكتبة'],
        status: 'متاح الآن',
      },
      {
        slug: 'majalis',
        title: 'مجالس السعد',
        kicker: 'حلقات ومجالس',
        icon: '◉',
        description: 'مجالس خاصة للقرآن والعلم والذكر بعضوية ودعوات آمنة.',
        features: ['إنشاء مجلس', 'دعوات آمنة', 'قائمة الأعضاء'],
        status: 'متاح الآن',
      },
      {
        slug: 'family',
        title: 'سعد الأسرة',
        kicker: 'مساحة العائلة',
        icon: '♧',
        description: 'مسارات أسرية خفيفة تعين العائلة على العبادة والتواصل.',
        features: ['مجلس الأسرة', 'ورد مشترك', 'تنبيهات العائلة'],
        status: 'متاح الآن',
      },
      {
        slug: 'community',
        title: 'مجتمع السعد',
        kicker: 'صحبة نافعة',
        icon: '☵',
        description: 'مجموعات ومحادثات آمنة مع الحظر والبلاغات والإشراف.',
        features: ['المجموعات', 'المحادثات', 'البلاغات'],
        status: 'متاح الآن',
      },
      {
        slug: 'nearby',
        title: 'قريب منك',
        kicker: 'المساجد القريبة',
        icon: '⌖',
        description: 'اكتشاف المساجد القريبة بعد إذن الموقع الاختياري.',
        features: ['الخريطة', 'الموقع الاختياري', 'المساجد القريبة'],
        status: 'متاح الآن',
      },
      {
        slug: 'place',
        title: 'أثر المكان',
        kicker: 'خدمة المجتمع',
        icon: '◇',
        description: 'إضافة مواقع المساجد والتحقق منها وخدمة المجتمع المحلي.',
        features: ['إضافة مسجد', 'منع التكرار', 'تأكيد مجتمعي'],
        status: 'متاح الآن',
      },
    ],
  },
  {
    id: 'impact',
    title: 'الأثر والنمو',
    description: 'عرض رحلة العضو وأثره وتقدمه بصورة واضحة ومحفّزة.',
    sections: [
      {
        slug: 'saad-card',
        title: 'بطاقة السعد',
        kicker: 'بطاقتك الشخصية',
        icon: '▤',
        description: 'ملخص مرئي للورد والتقدم والمشاركة والأثر.',
        features: ['عرض البطاقة', 'تخصيص الإطار', 'مشاركة'],
        status: 'متاح الآن',
      },
      {
        slug: 'saad-tree',
        title: 'شجرة السعد',
        kicker: 'شجرة الأثر',
        icon: '♜',
        description: 'شجرة تنمو بصرياً مع العبادات والمساهمات النافعة.',
        features: ['نمو الشجرة', 'سجل الأثر', 'مراحل جديدة'],
        status: 'متاح الآن',
      },
      {
        slug: 'achievements',
        title: 'لوحة الإنجازات',
        kicker: 'تقدمك',
        icon: '★',
        description: 'لوحة تعرض الاستمرار والإنجازات دون منافسة مزعجة.',
        features: ['الإنجازات', 'التقدم الشخصي', 'أهداف هادئة'],
        status: 'متاح الآن',
      },
      {
        slug: 'impact-report',
        title: 'تقرير أثر السعد',
        kicker: 'ملخص رحلتك',
        icon: '◈',
        description: 'تقرير شخصي يجمع مرحلة الشجرة والإنجازات ونشاط القرآن دون نشر تلقائي.',
        features: ['ملخص النشاط', 'مرحلة الشجرة', 'الخصوصية أولاً'],
        status: 'متاح الآن',
      },
      {
        slug: 'seed',
        title: 'بذرة السعد',
        kicker: 'فكرة من عضو',
        icon: '♢',
        description: 'استقبال أفكار الأعضاء النافعة وإبراز المساهمات المعتمدة بعد المراجعة.',
        features: ['إضافة فكرة', 'متابعة المراجعة', 'البذور المعتمدة'],
        status: 'متاح الآن',
      },
      {
        slug: 'library',
        title: 'مكتبة السعد',
        kicker: 'محتوى موثوق',
        icon: '▥',
        description: 'فهرس موحد لمساحات السعد الفعلية مع بحث وتصفية ووصول مباشر للمصدر.',
        features: ['تصفح المكتبة', 'البحث', 'التصفية'],
        status: 'متاح الآن',
      },
    ],
  },
];

export const saadSections = saadSectionGroups.flatMap((group) => group.sections);

export function getSaadSection(slug: string) {
  return saadSections.find((section) => section.slug === slug);
}

export function getSaadSectionHref(section: SaadSection): Route {
  if (section.slug === 'fajr') return '/today#fajr-al-saad' as Route;
  if (section.slug === 'place') return '/nearby' as Route;
  return `/${section.slug}` as Route;
}
