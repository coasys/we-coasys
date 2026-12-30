/**
 * Merges a package.json by its keys and not by its lines: `merge-package-json.mjs <base> <ours> <theirs> <path>`.
 * It is what `take-from-we.sh` does with each package.json both sides changed. The rule is the one for files:
 * what we took out stays out, what WE changed and we did not is taken. A key both changed differently is a
 * conflict: ours is written, the key is named, and the exit status is 1.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const [base, ours, theirs] = process.argv.slice(2, 5).map((f) => JSON.parse(readFileSync(f, 'utf8')));
const file = process.argv[5];
const isMap = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const conflicts = [];

function merge(b, o, t, at) {
  const out = {};
  for (const key of new Set([...Object.keys(o), ...Object.keys(t)])) {
    const where = [...at, key].join(' > ');
    if (!(key in o)) {
      if (key in b) continue;
      // The commands of WE's root run its apps and checks, which are not here.
      if (file === 'package.json' && at[0] === 'scripts') console.log(`${file}: left out: ${where}`);
      else out[key] = t[key];
    } else if (!(key in t)) {
      if (!(key in b) || !same(b[key], o[key])) out[key] = o[key];
    } else if (isMap(o[key]) && isMap(t[key]))
      out[key] = merge(isMap(b[key]) ? b[key] : {}, o[key], t[key], [...at, key]);
    else if (same(o[key], t[key]) || same(b[key], t[key])) out[key] = o[key];
    else if (same(b[key], o[key])) out[key] = t[key];
    else {
      conflicts.push(`${where}: ours ${JSON.stringify(o[key])}, WE ${JSON.stringify(t[key])}`);
      out[key] = o[key];
    }
  }
  return out;
}

const merged = merge(base, ours, theirs, []);
for (const group of ['dependencies', 'devDependencies', 'peerDependencies'])
  if (merged[group])
    merged[group] = Object.fromEntries(Object.entries(merged[group]).sort(([a], [b]) => (a < b ? -1 : 1)));
writeFileSync(file, `${JSON.stringify(merged, null, 2)}\n`);
for (const c of conflicts) console.log(`${file}: ${c}`);
process.exitCode = conflicts.length ? 1 : 0;
