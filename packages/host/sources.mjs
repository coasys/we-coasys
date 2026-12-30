/**
 * Which source of WE this package is made of. The files lie at the paths WE gave them, unchanged, so a merge from WE
 * reaches them. `tsup.config.ts` builds from here, and `scripts/host-files.mjs` finds the files that belong to it.
 */

/** WE's side of the two entries. */
export const ENTRIES = {
  functions: 'packages/app-shell/src/shared/sources/index.ts',
  interop: 'packages/app-shell/src/frameworks/solid/dsInterop.ts',
};

/**
 * Packages of WE that are not here, and the one file of each that is. What is taken from a package is bundled, so its
 * name never reaches whoever uses this one.
 */
export const FILES = {
  '@we/module-shared': 'packages/module-system/shared/src/module.ts',
  '@we/schema-shared': 'packages/schema-system/shared/src/messages.ts',
  '@we/template-kit': 'packages/templates/kit/src/we/taskStates.ts',
};

/** WE's own short way to write a path in app-shell. */
export const SHARED = 'packages/app-shell/src/shared';
