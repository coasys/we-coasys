/**
 * The files of WE that `packages/host` is built from, as they are at a commit: found by following the imports that are
 * there when the code runs. Types are not followed: they lead through half of WE's app, and a build does not need them.
 *
 *   node scripts/host-files.mjs <commit> [file …]     the paths, for the entries or for the files named
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';

import ts from 'typescript';

import { ENTRIES, FILES, SHARED } from '../packages/host/sources.mjs';

const [commit, ...named] = process.argv.slice(2);
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 28 });
const there = new Set(git('ls-tree', '-r', '--name-only', commit, 'packages').split('\n'));
const options = { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext, jsx: ts.JsxEmit.Preserve };

const found = new Set();
const missing = [];
const queue = named.length ? named : [...Object.values(ENTRIES), ...Object.values(FILES)];
while (queue.length) {
  const file = queue.pop();
  if (found.has(file)) continue;
  if (!there.has(file)) {
    missing.push(file);
    continue;
  }
  found.add(file);
  // Compiled first: what is only a type is gone then, also where the import does not say so.
  const code = ts.transpileModule(git('show', `${commit}:${file}`), { compilerOptions: options, fileName: file });
  for (const { fileName: name } of ts.preProcessFile(code.outputText, true, true).importedFiles) {
    const at = name.startsWith('.')
      ? path.join(path.dirname(file), name)
      : name.startsWith('@shared/')
        ? path.join(SHARED, name.slice('@shared/'.length))
        : FILES[name];
    if (!at) continue; // a package
    const hit = [at, `${at}.ts`, `${at}.tsx`, `${at}/index.ts`, at.replace(/\.js$/, '.ts')].find((f) => there.has(f));
    if (hit) queue.push(hit);
    else missing.push(`${name}, from ${file}`);
  }
}
console.log([...found].sort().join('\n'));
if (missing.length) {
  console.error(`packages/host needs what is not in ${commit}: ${missing.join('; ')}`);
  process.exit(1);
}
