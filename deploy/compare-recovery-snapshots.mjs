import { readFile } from 'node:fs/promises';

const [sourcePath, restoredPath] = process.argv.slice(2);
if (!sourcePath || !restoredPath) {
  throw new Error('Usage: node deploy/compare-recovery-snapshots.mjs <source.json> <restored.json>');
}

const allowedKeys = new Set([
  'snapshot_utc',
  'completed_prisma_migrations',
  'public_table_count',
  'quran_surahs',
  'quran_ayahs',
  'users_count',
  'profiles_count',
  'sessions_count',
  'active_file_records',
]);
const countKeys = [...allowedKeys].filter((key) => key !== 'snapshot_utc');

async function load(path, label) {
  const raw = (await readFile(path, 'utf8')).trim();
  const value = JSON.parse(raw);
  if (!value || Array.isArray(value) || typeof value !== 'object') {
    throw new Error(`${label} baseline must be one JSON object.`);
  }
  for (const key of Object.keys(value)) {
    if (!allowedKeys.has(key)) {
      throw new Error(`${label} baseline contains a non-allowlisted key: ${key}`);
    }
  }
  for (const key of countKeys) {
    if (typeof value[key] !== 'number' || !Number.isSafeInteger(value[key]) || value[key] < 0) {
      throw new Error(`${label} baseline has an invalid aggregate count for ${key}.`);
    }
  }
  return value;
}

const source = await load(sourcePath, 'Production');
const restored = await load(restoredPath, 'Restored');

if (Number(source.quran_surahs) !== 114 || Number(source.quran_ayahs) !== 6236) {
  throw new Error('Production snapshot does not match the verified Quran reference counts.');
}
if (Number(restored.quran_surahs) !== 114 || Number(restored.quran_ayahs) !== 6236) {
  throw new Error('Restored snapshot does not match the verified Quran reference counts.');
}

const mismatches = [];
for (const key of countKeys) {
  const before = Number(source[key]);
  const after = Number(restored[key]);
  if (before !== after) mismatches.push({ key, before, after });
}

const result = {
  status: mismatches.length === 0 ? 'match' : 'mismatch',
  compared_keys: countKeys,
  source_snapshot_utc: source.snapshot_utc ?? null,
  restored_snapshot_utc: restored.snapshot_utc ?? null,
  mismatches,
};

process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
if (mismatches.length > 0) process.exitCode = 1;
