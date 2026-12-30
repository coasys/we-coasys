/**
 * What this repository publishes: the one place for its address, the published names and the version.
 *
 *   node scripts/packages.mjs           compare each package.json with what stands here
 *   node scripts/packages.mjs --write   write it into each package.json
 *   node scripts/packages.mjs --names   the published names, in the order to publish
 *
 * In the source every package keeps the name WE gave it, so that a merge from WE stays small. Only
 * `scripts/pack.mjs` gives out the published names.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

/** The repository on GitHub. npm compares it with the repository a workflow publishes from. */
export const REPOSITORY = 'coasys/we-coasys';
/** `@we/tokens` is published as `@coasys/we-tokens`. */
export const publishedName = (name) => name.replace(/^@we\//, '@coasys/we-');
/** One version for all packages: they are built and published together. */
export const VERSION = '0.1.0';
/** What the Coasys Browser imports. What these need is published as well. */
const IMPORTED = 'tokens themes primitives components design-utils block-solid graph-solid expressions host'.split(' ');

export const ROOT = path.resolve(import.meta.dirname, '..');

const workspace = new Map();
(function look(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (!e.isDirectory() || ['node_modules', 'dist', 'src'].includes(e.name)) continue;
    const at = path.join(dir, e.name);
    try {
      const manifest = JSON.parse(readFileSync(path.join(at, 'package.json'), 'utf8'));
      workspace.set(manifest.name, { name: manifest.name, dir: at, manifest });
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    look(at);
  }
})(path.join(ROOT, 'packages'));

/** The packages to publish, each after those it needs. */
export const PACKAGES = [];
(function take(names, way) {
  for (const name of names) {
    const p = workspace.get(name);
    if (!p) {
      console.error(`${name} is needed (${way.join(' > ')}) and is not in this repository`);
      process.exit(1);
    }
    if (way.includes(name)) throw new Error(`a circle: ${[...way, name].join(' > ')}`);
    if (PACKAGES.includes(p)) continue;
    const { dependencies, peerDependencies } = p.manifest;
    take(
      Object.keys({ ...dependencies, ...peerDependencies }).filter((d) => d.startsWith('@we/')),
      [...way, name],
    );
    PACKAGES.push(p);
  }
})(
  IMPORTED.map((n) => `@we/${n}`),
  [],
);

/** What every published package.json has to say. */
export const facts = (p) => ({
  version: VERSION,
  license: 'MIT',
  repository: {
    type: 'git',
    url: `git+https://github.com/${REPOSITORY}.git`,
    directory: path.relative(ROOT, p.dir),
  },
  files: p.manifest.files ?? ['dist'],
  publishConfig: { ...p.manifest.publishConfig, access: 'public' },
});

/** The packages whose package.json says something else, with the names of the fields. */
export const stale = () =>
  PACKAGES.map((p) => ({
    p,
    fields: Object.entries(facts(p))
      .filter(([k, v]) => JSON.stringify(p.manifest[k]) !== JSON.stringify(v))
      .map(([k]) => k),
  })).filter((s) => s.fields.length);

/**
 * The root may not depend on a package of the workspace. pnpm runs the root's `prepare`, which builds `@we/cli`, only when
 * what the root depends on is linked, and a package linked before that has no `we-build`. It does not show where `dist` is
 * there from before: only a fresh install, as in CI, fails, with `we-build: not found`. Find the package another way, as
 * `conversionGaps.browser.test.ts` of the primitives does.
 */
const root = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const linked = Object.entries({ ...root.dependencies, ...root.devDependencies, ...root.optionalDependencies })
  .filter(([name, range]) => workspace.has(name) || /^(workspace|link|file):/.test(range))
  .map(([name]) => name);
if (linked.length) {
  console.error(`package.json of the root depends on ${linked.join(', ')}: see the note above this check`);
  process.exit(1);
}

if (process.argv[1] === import.meta.filename && process.argv.includes('--names')) {
  for (const p of PACKAGES) console.log(publishedName(p.name));
} else if (process.argv[1] === import.meta.filename) {
  const write = process.argv.includes('--write');
  for (const { p, fields } of stale()) {
    console.log(`${p.name}: ${fields.join(', ')}`);
    if (write)
      writeFileSync(path.join(p.dir, 'package.json'), `${JSON.stringify({ ...p.manifest, ...facts(p) }, null, 2)}\n`);
    else process.exitCode = 1;
  }
  if (!process.exitCode) console.log(`${PACKAGES.length} packages, version ${VERSION}, ${REPOSITORY}`);
}
