import { readFile } from 'node:fs/promises';

const root = new URL('../..', import.meta.url);
const read = async (path) => readFile(new URL(path, root), 'utf8');
const fail = (message) => { throw new Error(`App Store metadata gate failed: ${message}`); };

const metadata = await read('ios/release/AppStoreMetadata/ar-SA.md');
const publicSite = await read('web/lib/public-site.ts');
const support = await read('web/app/support/page.tsx');
const privacy = await read('web/app/privacy/page.tsx');
const decision = await read('release/1.0-launch-decision.md');

for (const [label, marker] of [
  ['support URL', 'https://alsaad.app/support'],
  ['privacy URL', 'https://alsaad.app/privacy'],
  ['marketing URL', 'https://alsaad.app'],
  ['bundle name', 'السعد'],
]) {
  if (!metadata.includes(marker)) fail(`Arabic metadata missing ${label}`);
}

if (!publicSite.includes("'/support'")) fail('support route is not part of the public sitemap contract');
if (!support.includes("canonical: '/support'")) fail('support page canonical metadata is missing');
if (!privacy.includes("canonical: '/privacy'")) fail('privacy page canonical metadata is missing');
if (!decision.includes('| Remote APNs | DEFERRED') || !decision.includes('| SMS OTP | DEFERRED')) {
  fail('1.0 channel scope must explicitly defer APNs and SMS OTP before App Store handoff');
}

for (const forbidden of ['example.com', 'TODO', 'PENDING URL', 'test@example']) {
  if (metadata.includes(forbidden)) fail(`metadata contains placeholder marker: ${forbidden}`);
}

console.log('Al-Saad Arabic App Store metadata, public support/privacy URLs, and deferred external-channel scope are consistent.');
