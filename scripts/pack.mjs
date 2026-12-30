/**
 * Makes the packages for npm out of the built ones, and changes nothing in the source.
 *
 *   pnpm build && node scripts/pack.mjs <folder>
 *
 * In the source a package is `@we/tokens`. Packed it is `@coasys/we-tokens`, and what it needs of the others
 * stands in its dependencies under the source name: `"@we/tokens": "npm:@coasys/we-tokens@^0.1.0"`. The files
 * in it go on importing `@we/tokens`, and so does whoever uses it, with the same line in its own package.json.
 *
 * A `@we/*` peer becomes a dependency. A package manager that finds a peer missing asks npm for it by
 * the name that stands there, and `@we` on npm is not ours. One version for all keeps it at one copy.
 *
 * It refuses a package whose files import something its package.json does not name.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, globSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { builtinModules } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';

import ts from 'typescript';

import { facts, PACKAGES, publishedName, ROOT, stale, VERSION } from './packages.mjs';

const out = path.resolve(process.argv[2] ?? path.join(ROOT, 'dist-packages'));
const old = stale();
if (old.length) {
  console.error(`run \`node scripts/packages.mjs --write\`: ${old.map((s) => s.p.name).join(', ')}`);
  process.exit(1);
}

const problems = [];
const ours = new Set(PACKAGES.map((p) => p.name));
const nameOf = (specifier) => specifier.split('/', specifier.startsWith('@') ? 2 : 1).join('/');

/** The exports whose files are in the package, without the condition that names a source file for work in this repository. */
function shipped(value, has) {
  if (typeof value === 'string') return has(value) ? value : undefined;
  const kept = Object.entries(value).flatMap(([k, v]) => {
    if (k === 'development') return [];
    const left = shipped(v, has);
    return left === undefined ? [] : [[k, left]];
  });
  return kept.length ? Object.fromEntries(kept) : undefined;
}

/** Each package a file names in an import, a re-export, `import()`, a type or a stylesheet's `@import`. */
function imported(file) {
  const text = readFileSync(file, 'utf8');
  const names = file.endsWith('.css')
    ? [...text.matchAll(/@import\s+(?:url\()?['"]([^'"]+)/g)].map((m) => m[1]).filter((s) => !s.includes(':'))
    : ts.preProcessFile(text, true, true).importedFiles.map((f) => f.fileName);
  return names.filter((s) => !/^[./#]/.test(s) && !s.startsWith('node:') && !builtinModules.includes(s)).map(nameOf);
}

const stages = mkdtempSync(path.join(tmpdir(), 'we-pack-'));
mkdirSync(out, { recursive: true });
for (const f of globSync('coasys-we-*.tgz', { cwd: out })) rmSync(path.join(out, f));
const order = [];
try {
  for (const p of PACKAGES) {
    const { manifest } = p;
    const say = (what) => problems.push(`${p.name}: ${what}`);
    const stage = path.join(stages, p.name.replace('/', '-'));
    mkdirSync(stage);
    for (const f of facts(p).files) {
      if (!existsSync(path.join(p.dir, f))) say(`${f} is not there. Was it built?`);
      // No source maps: they hold the whole source once more, and are three quarters of the size.
      else cpSync(path.join(p.dir, f), path.join(stage, f), { recursive: true, filter: (at) => !at.endsWith('.map') });
    }
    const readme = path.join(p.dir, 'README.md');
    if (existsSync(readme)) cpSync(readme, path.join(stage, 'README.md'));
    cpSync(path.join(ROOT, 'LICENSE'), path.join(stage, 'LICENSE'));

    const files = globSync('**/*.{js,mjs,ts,mts,css}', { cwd: stage });
    for (const f of files) {
      const at = path.join(stage, f);
      const text = readFileSync(at, 'utf8');
      const bare = text.replace(/\n?(\/\/# sourceMappingURL=\S+|\/\*# sourceMappingURL=\S+ \*\/)\s*$/, '\n');
      if (bare !== text) writeFileSync(at, bare);
    }

    const { scripts: _s, devDependencies: _d, context: _c, we: _w, exports, ...rest } = manifest;
    const dependencies = {};
    const peerDependencies = {};
    for (const [name, range] of Object.entries({ ...manifest.dependencies, ...manifest.peerDependencies })) {
      if (ours.has(name)) dependencies[name] = `npm:${publishedName(name)}@^${VERSION}`;
      else if (range.startsWith('workspace:')) say(`needs ${name}, which is not published`);
      else (manifest.dependencies?.[name] ? dependencies : peerDependencies)[name] = range;
    }
    for (const f of files) {
      for (const name of imported(path.join(stage, f))) {
        if (name === p.name || name in dependencies || name in peerDependencies) continue;
        // Only its types are used, or it was bundled: a declaration still names it.
        if (ours.has(name) && /\.d\.m?ts$|\.ts$/.test(f)) dependencies[name] = `npm:${publishedName(name)}@^${VERSION}`;
        else say(`${f} imports ${name}, which its package.json does not name`);
      }
    }
    const has = (target) => globSync(target.replace(/^\.\//, ''), { cwd: stage }).length > 0;
    const left = Object.fromEntries(
      Object.entries(exports).flatMap(([k, v]) => {
        const kept = shipped(v, has);
        if (!kept) say(`export ${k} has no file`);
        return kept ? [[k, kept]] : [];
      }),
    );
    const packed = {
      ...rest,
      name: publishedName(p.name),
      ...facts(p),
      exports: left,
      dependencies: Object.fromEntries(Object.entries(dependencies).sort(([a], [b]) => (a < b ? -1 : 1))),
      peerDependencies,
    };
    writeFileSync(path.join(stage, 'package.json'), `${JSON.stringify(packed, null, 2)}\n`);
    if (/workspace:/.test(JSON.stringify(packed))) say('a workspace: specifier is left');

    const run = spawnSync('pnpm', ['pack', '--pack-destination', out], { cwd: stage, encoding: 'utf8' });
    if (run.status) say(`pnpm pack: ${run.stderr || run.stdout}`);
    order.push(`${packed.name.slice(1).replace('/', '-')}-${VERSION}.tgz`);
  }
} finally {
  rmSync(stages, { recursive: true });
}
if (problems.length) {
  console.error([...new Set(problems)].join('\n'));
  process.exit(1);
}
// The order to publish in: each after what it needs.
writeFileSync(path.join(out, 'order.txt'), `${order.join('\n')}\n`);
console.log(`${order.length} packages in ${out}`);
