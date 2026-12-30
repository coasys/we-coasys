import { cpSync } from 'node:fs';
import path from 'node:path';

import { defineConfig } from 'tsup';

import { FILES, SHARED } from './sources.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const files = Object.fromEntries(Object.entries(FILES).map(([name, file]) => [name, path.join(root, file)]));

export default defineConfig({
  entry: ['src/functions.js', 'src/interop.js'],
  format: ['esm'],
  // Written by hand beside the entries: see tsconfig.json.
  dts: false,
  sourcemap: true,
  clean: true,
  target: 'es2022',
  splitting: false,
  // A package of which nothing is used in the end leaves no empty import behind.
  treeshake: { moduleSideEffects: 'no-external' },
  // Every other package of WE stays an import, so that a page has one copy of it. One that package.json does not name as a
  // dependency stops `scripts/pack.mjs`.
  external: [/^@we\//, 'solid-js'],
  noExternal: [...Object.keys(FILES), '@we/calendar', '@we/clock', /^@shared\//],
  esbuildOptions(options) {
    // WE's files stand outside this folder: what they import is found from here.
    options.nodePaths = [path.join(import.meta.dirname, 'node_modules')];
    options.alias = { ...files, '@shared': path.join(root, SHARED) };
  },
  async onSuccess() {
    for (const name of ['functions.d.ts', 'interop.d.ts']) cpSync(`src/${name}`, `dist/${name}`);
  },
});
