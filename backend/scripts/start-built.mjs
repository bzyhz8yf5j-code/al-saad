import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const candidates = ['dist/main.js', 'dist/src/main.js'];
const entry = candidates.find((candidate) => existsSync(resolve(candidate)));

if (!entry) {
  const distEntries = existsSync(resolve('dist'))
    ? readdirSync(resolve('dist'), { recursive: true })
        .map(String)
        .slice(0, 100)
    : [];

  console.error('Unable to locate the compiled Al-Saad Backend entry point.');
  console.error('Checked:', candidates.join(', '));
  console.error('dist contents:', distEntries);
  process.exit(1);
}

console.log(`Starting Al-Saad Backend from ${entry}`);
await import(pathToFileURL(resolve(entry)).href);
