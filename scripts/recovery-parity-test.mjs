import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = await mkdtemp(join(tmpdir(), 'saad-recovery-gate-'));
const sourcePath = join(dir, 'source.json');
const targetPath = join(dir, 'target.json');
const fixture = {
  snapshot_utc: '2026-11-18T00:00:00.000Z',
  completed_prisma_migrations: 30,
  public_table_count: 72,
  quran_surahs: 114,
  quran_ayahs: 6236,
  users_count: 0,
  profiles_count: 0,
  sessions_count: 0,
  active_file_records: 0,
};
async function verify(target, shouldPass) {
  await writeFile(sourcePath, JSON.stringify(fixture));
  await writeFile(targetPath, JSON.stringify(target));
  const result = spawnSync(process.execPath, ['deploy/compare-recovery-snapshots.mjs', sourcePath, targetPath], { encoding: 'utf8' });
  assert.equal(result.status === 0, shouldPass, 'Unexpected recovery comparison result: ' + result.stderr);
}
try {
  await verify(fixture, true);
  await verify({ ...fixture, users_count: 1 }, false);
  await verify({ ...fixture, quran_ayahs: 6235 }, false);
  await verify({ ...fixture, sessions_count: null }, false);
  await verify({ ...fixture, sessions_count: '0' }, false);
  await verify({ ...fixture, sessions_count: false }, false);
  await verify({ ...fixture, sessions_count: undefined }, false);
  await verify({ ...fixture, extra_field: 'unexpected' }, false);
} finally { await rm(dir, { recursive: true, force: true }); }
console.log('CI recovery parity regression tests passed (8 synthetic cases; no database access).');
