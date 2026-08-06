import { existsSync, readdirSync, statSync } from 'node:fs';
import { resolve, join, relative, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const distRoot = resolve('dist');
const preferredCandidates = ['dist/main.js', 'dist/src/main.js'];

function findMainFiles(root) {
  if (!existsSync(root)) return [];

  const matches = [];
  const stack = [root];

  while (stack.length > 0) {
    const current = stack.pop();
    if (!current) continue;

    for (const entry of readdirSync(current)) {
      const absolute = join(current, entry);
      const stats = statSync(absolute);

      if (stats.isDirectory()) {
        stack.push(absolute);
        continue;
      }

      if (stats.isFile() && entry === 'main.js') {
        matches.push(absolute);
      }
    }
  }

  return matches.sort((left, right) => {
    const leftPath = relative(distRoot, left).split(sep).join('/');
    const rightPath = relative(distRoot, right).split(sep).join('/');

    const rank = (value) => {
      if (value === 'main.js') return 0;
      if (value === 'src/main.js') return 1;
      if (value.endsWith('/src/main.js')) return 2;
      return 3;
    };

    return rank(leftPath) - rank(rightPath) || leftPath.localeCompare(rightPath);
  });
}

const preferredEntry = preferredCandidates.find((candidate) =>
  existsSync(resolve(candidate)),
);
const discoveredEntries = findMainFiles(distRoot);
const entry = preferredEntry
  ? resolve(preferredEntry)
  : discoveredEntries[0];

if (!entry) {
  const distEntries = existsSync(distRoot)
    ? readdirSync(distRoot, { recursive: true }).map(String).slice(0, 200)
    : [];

  console.error('Unable to locate the compiled Al-Saad Backend entry point.');
  console.error('Checked preferred paths:', preferredCandidates.join(', '));
  console.error('Discovered main.js files:', discoveredEntries);
  console.error('dist contents:', distEntries);
  process.exit(1);
}

console.log(`Starting Al-Saad Backend from ${relative(process.cwd(), entry)}`);
await import(pathToFileURL(entry).href);
