export const AL_SAAD_SITE_URL = 'https://alsaad.app';
export const AL_SAAD_SITE_NAME = 'السعد';
export const AL_SAAD_SITE_TITLE = 'السعد | وقف رقمي وأثرٌ باقٍ';
export const AL_SAAD_SITE_DESCRIPTION =
  'منصة إسلامية عربية تجمع القرآن والصلاة والذكر والدعاء والصحبة النافعة وخدمة المجتمع في تجربة خفيفة تحترم الخصوصية.';

export const AL_SAAD_PUBLIC_ROUTES = ['/', '/about', '/privacy', '/terms', '/support'] as const;

export const AL_SAAD_PRIVATE_ROUTES = [
  '/api/',
  '/login',
  '/register',
  '/forgot-password',
  '/dashboard',
  '/sections',
  '/today',
  '/settings',
  '/security',
  '/account',
  '/messages',
  '/notifications',
  '/members',
  '/community',
  '/family',
  '/lasting-light',
  '/majalis',
  '/dua-box',
  '/nearby',
  '/seed',
  '/quran',
  '/prayer',
  '/supervision',
] as const;
