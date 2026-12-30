import path from 'node:path';

import { defineConfig } from 'vitest/config';

import { FILES, SHARED } from './sources.mjs';

const root = path.resolve(import.meta.dirname, '../..');

/** WE's tests of the files this package is built from, at their own places, and ours. */
export default defineConfig({
  root,
  plugins: [
    {
      // WE's files stand outside this folder: what they import is found from here.
      name: 'packages-of-host',
      resolveId(id: string) {
        if (!id.startsWith('@we/') || id in FILES) return null;
        return this.resolve(id, path.join(import.meta.dirname, 'package.json'), { skipSelf: true });
      },
    },
  ],
  resolve: {
    alias: {
      ...Object.fromEntries(Object.entries(FILES).map(([name, file]) => [name, path.join(root, file)])),
      '@shared': path.join(root, SHARED),
    },
  },
  test: {
    include: ['packages/host/tests/*.test.ts', 'packages/app-shell/tests/*.test.ts'],
  },
});
