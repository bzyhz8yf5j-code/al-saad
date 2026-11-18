import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const roots = ['app', 'components'];
const forbiddenBrandLiterals = [
  '#0f684f',
  '#0b3d2e',
  '#0b5b43',
  '#0b6549',
  '#0a6148',
  '#0a5f47',
  '#073d32',
  '#07392f',
  '#0e5b4d',
  '#0f5e47',
  '#2a9d76',
  'rgba(11, 91, 67',
  'rgba(15, 104, 79',
  'rgba(14, 91, 76',
  'rgba(18, 84, 70',
];

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === '.next') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walk(full));
    else if (entry.isFile() && full.endsWith('.css')) files.push(full);
  }
  return files;
}

const violations = [];
for (const root of roots) {
  for (const file of await walk(root)) {
    const source = (await readFile(file, 'utf8')).toLowerCase();
    for (const literal of forbiddenBrandLiterals) {
      if (source.includes(literal.toLowerCase())) {
        violations.push(`${file}: ${literal}`);
      }
    }
  }
}

if (violations.length) {
  throw new Error(
    'Legacy green brand literals returned after navy/gold approval:\n' +
      violations.join('\n'),
  );
}

const globals = await readFile('app/globals.css', 'utf8');
for (const marker of ['#0a2342', '#06172d', '#d4a646', '#f7f3ea', '#14263f']) {
  if (!globals.toLowerCase().includes(marker)) {
    throw new Error(`Approved Web brand token is missing from globals.css: ${marker}`);
  }
}

const finalMemberLayer = await readFile('app/(member)/member-brand-navy-gold.css', 'utf8');
for (const marker of ['#0a2342', '#06172d', '#d4a646', '.member-bottom-nav']) {
  if (!finalMemberLayer.toLowerCase().includes(marker.toLowerCase())) {
    throw new Error(`Final member brand layer is missing: ${marker}`);
  }
}

const featureRules = [
  ['app/(member)/messages/messages.css', ['.messages-conversation { min-height: 66px;', '.messages-bubble p { font-size: 1rem;']],
  ['app/(member)/member-majalis-live.css', ['.live-primary', '.live-leave', '.majlis-live-room__mic-note']],
  ['components/member/member-status-rail-v2.module.css', ['.addLabel, .tileName { font-size: .875rem;', '.publish, .removeMedia, .delete, .viewsButton { min-height: 44px; }']],
  ['components/supervision/supervision-dashboard.module.css', ['.shell :is(button,input,select):focus-visible', '.stats { grid-template-columns: repeat(2, minmax(0,1fr)); }']],
  ['components/member/member-status-rail.tsx', ["window.confirm('هل تريد حذف هذه الحالة؟"]],
];
for (const [file, markers] of featureRules) {
  const source = await readFile(file, 'utf8');
  for (const marker of markers) if (!source.includes(marker)) throw new Error(`Feature visual contract missing: ${file}: ${marker}`);
}
const approvedAssets = [
  ['public/brand/al-saad-v3-polished.png', 'bf3fceeafa4f8baedfea8133aeef2d0914b3d053e80c9dea075cbeed7b544386'],
  ['public/brand/al-saad-primary-lockup.webp', 'b8c23829c7ac1e3614517f160f2d1436c30fb181e51d071e836b27716b1d9424'],
];
for (const [file, expected] of approvedAssets) {
  const actual = createHash('sha256').update(await readFile(file)).digest('hex');
  if (actual !== expected) throw new Error(`Approved V3 logo asset changed: ${file}`);
}
const publicHome = await readFile('app/page.tsx', 'utf8');
if (!publicHome.includes('src="/brand/al-saad-primary-lockup.webp"')) {
  throw new Error('Approved polished V3 is not linked on the public home');
}
const wordmark = await readFile('components/brand/saad-mark.tsx', 'utf8');
if (!wordmark.includes('src="/brand/al-saad-wordmark-v3.webp"')) {
  throw new Error('Transparent V3 wordmark must remain in compact surfaces');
}
const dashboard = await readFile('app/(member)/dashboard/page.tsx', 'utf8');
if (dashboard.includes('Date.now()') || !dashboard.includes('const nextPrayer = schedule?.nextPrayer ?? null;')) {
  throw new Error('Dashboard must use the next prayer computed by the backend without reading the clock during render');
}
if (!wordmark.includes("import Image from 'next/image'") || !wordmark.includes('unoptimized')) {
  throw new Error('The approved transparent wordmark must use the original asset with Next Image');
}
const room = await readFile('components/majalis/majlis-live-audio-room-v2.tsx', 'utf8');
for (const marker of ['const peers = peersRef.current;', 'const pendingIce = pendingIceRef.current;', 'for (const peer of peers.values()) peer.close();', 'pendingIce.clear();']) {
  if (!room.includes(marker)) throw new Error('Council cleanup contract missing: ' + marker);
}
console.log('Al-Saad navy/gold brand consistency gate passed with verified polished V3 assets and no legacy green brand literals.');
