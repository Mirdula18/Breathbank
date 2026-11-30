// Release gate (docs/CODE_QUALITY.md §6): fails if placeholders remain in shipped files.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const PATTERN = /\b(TODO|FIXME|TBD)\b|LINK HERE|\{\{[A-Z_]+\}\}/;
const ROOTS = ['src', 'README.md', 'public'];

const files = (path: string): string[] =>
  statSync(path).isDirectory()
    ? readdirSync(path).flatMap((name) => files(join(path, name)))
    : [path];

const hits = ROOTS.flatMap(files).flatMap((file) =>
  readFileSync(file, 'utf8')
    .split('\n')
    .flatMap((line, i) => (PATTERN.test(line) ? [`${file}:${String(i + 1)}: ${line.trim()}`] : [])),
);

if (hits.length > 0) {
  console.error(`Placeholders found:\n${hits.join('\n')}`);
  process.exit(1);
}
console.log('No placeholders found.');
