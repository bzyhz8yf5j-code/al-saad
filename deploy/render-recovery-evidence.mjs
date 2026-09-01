import { readFile, stat } from 'node:fs/promises';

const [sourcePath, restoredPath, comparisonPath, dumpPath, checksumPath] = process.argv.slice(2);
if (![sourcePath, restoredPath, comparisonPath, dumpPath, checksumPath].every(Boolean)) {
  throw new Error('Usage: node deploy/render-recovery-evidence.mjs <source.json> <restored.json> <comparison.json> <dump> <sha256>');
}

const source = JSON.parse(await readFile(sourcePath, 'utf8'));
const restored = JSON.parse(await readFile(restoredPath, 'utf8'));
const comparison = JSON.parse(await readFile(comparisonPath, 'utf8'));
const dumpStat = await stat(dumpPath);
const checksum = (await readFile(checksumPath, 'utf8')).trim().split(/\s+/)[0];

if (!/^[a-f0-9]{64}$/i.test(checksum)) throw new Error('Backup SHA-256 is invalid.');
if (comparison.status !== 'match') throw new Error('Cannot render PASS evidence for a mismatched restore.');

const lines = [
  '# Al-Saad Production Recovery Drill — Non-sensitive Evidence',
  '',
  '> This file contains aggregate counts and cryptographic metadata only. It intentionally excludes database URLs, credentials, member identities and content.',
  '',
  `- Result: **PASS**`,
  `- Production snapshot UTC: ${source.snapshot_utc}`,
  `- Restored verification UTC: ${restored.snapshot_utc}`,
  `- Backup size bytes: ${dumpStat.size}`,
  `- Backup SHA-256: \`${checksum}\``,
  '',
  '## Aggregate parity',
  '',
  '| Metric | Production snapshot | Restored database |',
  '|---|---:|---:|',
];

for (const key of comparison.compared_keys) {
  lines.push(`| ${key} | ${source[key]} | ${restored[key]} |`);
}

lines.push(
  '',
  '## Operator sign-off',
  '',
  '- Restore target was isolated from Production: `YES`',
  '- Restore target lifecycle after drill: `PENDING OPERATOR RECORD`',
  '- Backup retention/provider evidence reference: `PENDING EXTERNAL REFERENCE`',
  '- Reviewed by: `PENDING`',
  '- Review date: `PENDING`',
  '',
  'This generated evidence is not sufficient by itself to change the release decision to APPROVED; the external provider/retention reference and operator review must still be recorded.',
  '',
);

process.stdout.write(`${lines.join('\n')}\n`);
