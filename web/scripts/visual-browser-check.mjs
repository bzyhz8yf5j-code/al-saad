import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';

const require = createRequire(import.meta.url);
const output = '.tmp/visual-browser';
const api = 'http://127.0.0.1:3000/api/v1';
const site = 'http://127.0.0.1:3001';
assert.equal(process.env.API_BASE_URL, api, 'Only the isolated local backend is allowed');
assert.equal(process.env.DATABASE_URL, 'postgresql://postgres:circleci_local_only@127.0.0.1:5432/al_saad_ci');
assert.equal(process.env.DELIVERY_TEST_MODE, 'true');
await mkdir(output, { recursive: true });

async function register(label) {
  const suffix = randomUUID().replaceAll('-', '').slice(0, 12);
  const response = await fetch(api + '/auth/register', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      email: `visual-${label}-${suffix}@example.com`,
      password: `Saad-${suffix}-Secure!`,
      fullName: label === 'member' ? 'عضو تجريبي' : 'صديق تجريبي',
      gender: 'MALE', birthDate: '1990-01-01', countryCode: 'IQ', city: 'Baghdad',
    }),
  });
  assert.equal(response.status, 201, 'Isolated visual fixture registration failed');
  const tokens = (await response.json()).data;
  assert.ok(tokens.accessToken && tokens.refreshToken);
  const identity = await fetch(api + '/auth/me', {
    headers: { authorization: 'Bearer ' + tokens.accessToken },
  });
  assert.equal(identity.status, 200);
  return { ...tokens, publicId: (await identity.json()).data.publicId };
}

const member = await register('member');
const friend = await register('friend');
const conversation = await fetch(api + '/conversations/direct/' + friend.publicId, {
  method: 'POST', headers: { authorization: 'Bearer ' + member.accessToken },
});
assert.equal(conversation.status, 201);
const conversationId = (await conversation.json()).data.publicId;
const sent = await fetch(api + '/conversations/' + conversationId + '/messages', {
  method: 'POST',
  headers: { authorization: 'Bearer ' + friend.accessToken, 'content-type': 'application/json' },
  body: JSON.stringify({ body: 'السلام عليكم، هذه رسالة تجريبية للفحص البصري.' }),
});
assert.equal(sent.status, 201);

const routes = ['/login', '/dashboard', '/messages', '/majalis', '/settings', '/quran'];
const report = [];
const failures = [];
const browser = await chromium.launch({ headless: true });
try {
  for (const width of [390, 1440, 320]) {
    for (const mode of ['light', 'dark']) {
      const context = await browser.newContext({
        viewport: { width, height: width < 500 ? 844 : 1000 },
        colorScheme: mode, locale: 'ar-IQ', reducedMotion: 'reduce', bypassCSP: true,
      });
      await context.addInitScript((theme) => localStorage.setItem('al-saad-theme', theme), mode);
      const page = await context.newPage();
      try {
        for (const route of width === 320 ? ['/dashboard'] : routes) {
          const name = route.slice(1) + '-' + width + '-' + mode;
          try {
            if (route !== '/login') {
              await context.addCookies([
                { name: 'al_saad_access', value: member.accessToken, url: site, httpOnly: true, sameSite: 'Lax' },
                { name: 'al_saad_refresh', value: member.refreshToken, url: site, httpOnly: true, sameSite: 'Lax' },
              ]);
            }
            const response = await page.goto(site + route, { waitUntil: 'domcontentloaded', timeout: 30000 });
            assert.ok(response?.ok(), 'Failed page response');
            assert.equal(new URL(page.url()).pathname, route, 'Unexpected route redirect');
            await page.locator('body').waitFor({ state: 'visible' });
            await page.evaluate(() => document.fonts.ready);
            await page.waitForFunction((theme) => document.documentElement.dataset.saadTheme === theme, mode);
            if (route === '/dashboard') {
              await page.getByRole('heading', { name: 'بيت السعد' }).waitFor();
              assert.equal(await page.locator('.saad-home__shortcuts a').count(), 4);
              for (const label of ['أكمل القرآن', 'الصلاة القادمة', 'خطوة اليوم']) {
                await page.getByRole('link', { name: new RegExp(label) }).first().waitFor();
              }
            }
            if (route === '/messages') await page.getByText('السلام عليكم، هذه رسالة تجريبية للفحص البصري.', { exact: true }).first().waitFor({ timeout: 15000 });
            const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
            await page.screenshot({ path: output + '/' + name + '.png', fullPage: true, animations: 'disabled' });
            await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
            const violations = await page.evaluate(async () => {
              const result = await window.axe.run({ runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } });
              return result.violations.map(({ id, impact, description, nodes }) => ({
                id, impact, description, targets: nodes.map((node) => node.target),
              }));
            });
            report.push({ name, overflow, violations });
            if (overflow > 2) failures.push(name + ': horizontal page overflow ' + overflow + 'px');
          } catch (error) {
            failures.push(name + ': ' + String(error.message ?? error));
            await page.screenshot({ path: output + '/' + name + '-failure.png', animations: 'disabled' }).catch(() => {});
          }
        }
      } finally { await context.close(); }
    }
  }
} finally {
  await browser.close();
  await writeFile(output + '/report.json', JSON.stringify({ report, failures }, null, 2));
}
console.log('Visual checks: ' + report.length + ' completed; ' + failures.length + ' functional/layout failures.');
console.log('WCAG violations are recorded as audit findings in report.json; no claim of accessibility compliance.');
if (failures.length) throw new Error(failures.join('\n'));
