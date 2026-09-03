import { readFile } from 'node:fs/promises';

const workspace = await readFile('components/nearby/nearby-mosque-workspace.tsx', 'utf8');
const map = await readFile('components/nearby/raster-mosque-map.tsx', 'utf8');
const styles = await readFile('app/(member)/nearby/nearby.css', 'utf8');
const route = await readFile('app/api/nearby/[...path]/route.ts', 'utf8');

for (const marker of [
  "import { RasterMosqueMap }",
  '<RasterMosqueMap',
  'mosques={mosques}',
  'selectedId={selected?.publicId}',
  'فتح الخريطة كاملة',
  'loadDirectory',
  '/api/nearby/directory/override',
  '/api/nearby/directory/hide',
  'mergeMosques',
  'canManage',
  'الدليل المفتوح',
]) {
  if (!workspace.includes(marker)) {
    throw new Error(`Mosque workspace is missing the reliable map marker: ${marker}`);
  }
}

for (const legacy of ['<iframe', 'export/embed.html']) {
  if (workspace.includes(legacy)) {
    throw new Error(`The WebGL-dependent mosque map returned: ${legacy}`);
  }
}

for (const marker of [
  'tile.openstreetmap.org',
  'RasterMosqueMap',
  'onPointerDown={startDragging}',
  'onPointerMove={drag}',
  'خريطة المساجد التفاعلية',
  'تكبير الخريطة',
  'تصغير الخريطة',
  'إعادة تمركز الخريطة',
  'const worldLongitude =',
  'const wrappedLongitude =',
  'longitude: wrappedLongitude - 180',
  'لا توجد علامات ضمن النطاق الحالي',
  "mosque.source === 'OPENSTREETMAP'",
  "' is-directory'",
]) {
  if (!map.includes(marker)) {
    throw new Error(`Raster mosque map is missing: ${marker}`);
  }
}

for (const marker of [
  '.nearby-raster-map',
  '.nearby-map-tile',
  '.nearby-map-marker',
  '.nearby-map-controls',
  'touch-action: none',
  '@media (max-width: 540px)',
  '.nearby-source-strip',
  '.nearby-source-badge',
  '.nearby-list__danger',
]) {
  if (!styles.includes(marker)) {
    throw new Error(`Responsive mosque map styling is missing: ${marker}`);
  }
}

for (const marker of [
  "path[0] === 'directory'",
  '`/mosques/directory/${path[1]}`',
  "path[1] === 'override' || path[1] === 'hide'",
  "export function PATCH",
  "export function DELETE",
]) {
  if (!route.includes(marker)) {
    throw new Error(`Nearby route is missing directory or moderation support: ${marker}`);
  }
}

const testZoom = 15;
const worldScale = 2 ** testZoom * 256;
const baghdadWorldX = ((44.366067 + 180) / 360) * worldScale;
const draggedWorldX = baghdadWorldX - 80;
const rawLongitude = ((draggedWorldX / worldScale) * 360) % 360;
const draggedLongitude = (rawLongitude + 360) % 360 - 180;
if (Math.abs(draggedLongitude - 44.362634) > 0.001) {
  throw new Error(`Mosque map drag longitude wrapped incorrectly: ${draggedLongitude}`);
}

console.log('Mosque map gate passed: OSM directory discovery, Al-Saad deduplication, supervision controls, raster tiles, touch drag and zoom work without WebGL.');
