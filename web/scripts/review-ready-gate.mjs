import { access, readFile } from 'node:fs/promises';

function requireAll(source, markers, label) {
  for (const marker of markers) {
    if (!source.includes(marker)) throw new Error(`${label} is missing: ${marker}`);
  }
}

function forbidAny(source, markers, label) {
  for (const marker of markers) {
    if (source.includes(marker)) throw new Error(`${label} contains unfinished/legacy UI: ${marker}`);
  }
}

const login = await readFile('components/auth/login-form.tsx', 'utf8');
requireAll(login, ["router.replace('/dashboard')"], 'Returning-member login');
forbidAny(login, ["router.replace('/noor')"], 'Returning-member login');

const register = await readFile('components/auth/register-form.tsx', 'utf8');
requireAll(register, ["router.replace('/noor')"], 'New-member onboarding');

const noor = await readFile('app/(member)/noor/page.tsx', 'utf8');
requireAll(noor, ['أهلاً بك في قاعة النور', 'الدخول إلى الرئيسية', 'ابدأ ورد اليوم'], 'Noor onboarding');
forbidAny(noor, ['كل الأقسام'], 'Noor onboarding');

const wird = await readFile('components/quran/daily-wird-card.tsx', 'utf8');
forbidAny(wird, ['قريباً', 'يُفعّل بعد اعتماد مصدر صوت موثوق', 'wird-actions'], 'Daily Wird');
requireAll(wird, ['شارك إنجازك', 'أكملت ورد اليوم', 'ابدأ التلاوة'], 'Daily Wird');

const sections = await readFile('app/(member)/sections/page.tsx', 'utf8');
forbidAny(sections, ['معاينة القسم', 'الهيكل جاهز', 'status-chip--live'], 'Sections directory');
requireAll(sections, ['فتح القسم', 'كل الأقسام'], 'Sections directory');

const registry = await readFile('lib/saad-sections.ts', 'utf8');
forbidAny(registry, ['هيكل النسخة الأولى', "slug: 'saad-tree'", "title: 'شجرة السعد'"], 'Visible section registry');

const proxy = await readFile('proxy.ts', 'utf8');
forbidAny(proxy, ['/saad-tree'], 'Protected routes');

const home = await readFile('app/page.tsx', 'utf8');
forbidAny(home, ["icon: 'saad-tree'"], 'Public home');

const layout = await readFile('app/(member)/layout.tsx', 'utf8');
forbidAny(layout, ['member-approved-ux-lock.css'], 'Member layout');

for (const removedPath of [
  'app/(member)/saad-tree/page.tsx',
  'app/(member)/[section]/page.tsx',
  'app/(member)/member-approved-ux-lock.css',
]) {
  try {
    await access(removedPath);
    throw new Error(`Removed review-only surface still exists: ${removedPath}`);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Removed review-only surface')) throw error;
  }
}

console.log('Al-Saad review-ready gate passed: onboarding, live sections, daily Wird and current impact surfaces are complete without visible preview/coming-soon leftovers.');
