import { access, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, sep } from 'node:path';

const require = createRequire(import.meta.url);

let resolvedEntry;
try {
  resolvedEntry = require.resolve('adhan');
} catch (error) {
  console.error('Unable to resolve the installed adhan package.');
  throw error;
}

const cjsSegment = `${sep}lib${sep}cjs${sep}`;
if (!resolvedEntry.includes(cjsSegment)) {
  console.log(`Adhan resolves outside lib/cjs; no CommonJS compatibility patch is needed: ${resolvedEntry}`);
  process.exit(0);
}

const cjsDirectory = dirname(resolvedEntry);
const cjsEntry = join(cjsDirectory, 'Adhan.js');
const boundaryFile = join(cjsDirectory, 'package.json');

await access(cjsEntry);

let existing = {};
try {
  existing = JSON.parse(await readFile(boundaryFile, 'utf8'));
} catch (error) {
  if (error?.code !== 'ENOENT') throw error;
}

if (existing.type !== 'commonjs') {
  await writeFile(
    boundaryFile,
    `${JSON.stringify({ ...existing, type: 'commonjs' }, null, 2)}\n`,
    'utf8',
  );
  console.log('Applied the Adhan CommonJS package boundary.');
} else {
  console.log('Adhan CommonJS package boundary is already present.');
}

const adhan = require('adhan');
const calculationMethodType = typeof adhan.CalculationMethod;
if (
  typeof adhan.Coordinates !== 'function' ||
  !['function', 'object'].includes(calculationMethodType) ||
  typeof adhan.PrayerTimes !== 'function'
) {
  throw new Error('Adhan CommonJS runtime verification failed.');
}

console.log('Adhan CommonJS runtime verification passed.');
