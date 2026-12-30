# WE packages of the Coasys Browser

The design system, the block editor, the graph view and the expression language of [WE](https://github.com/coasys/we), as
the packages the Coasys Browser takes from npm.

This is a fork that shares its history with WE. What the browser does not use is taken out. The source keeps the names WE
gave it (`@we/tokens`), so changes can go both ways. On npm the packages are called `@coasys/we-tokens` and so on.

| Branch     | What it is                                                                    |
| ---------- | ----------------------------------------------------------------------------- |
| `main`     | our line. It began at WE's commit `0e712f95e`. Packages are published from it |
| `upstream` | WE's `dev` as it is. Nobody commits to it                                     |

## The packages

| On npm: `@coasys/we-…`                                             | Here                                     | What it is                                                           |
| ------------------------------------------------------------------ | ---------------------------------------- | -------------------------------------------------------------------- |
| **`tokens`**                                                       | `packages/design-system/1-tokens`        | sizes, colours, roles, fonts, as CSS variables and as names          |
| **`themes`**                                                       | `packages/design-system/2-themes`        | the themes, and the code that puts one on                            |
| **`primitives`**                                                   | `packages/design-system/3-primitives`    | the elements: `we-button`, `we-icon`, …                              |
| **`components`**                                                   | `packages/design-system/4-components`    | what is built of them in Solid: rows, cards, menus                   |
| **`design-utils`**                                                 | `packages/design-system/utils`           | from the props of an element to its style                            |
| **`block-solid`**                                                  | `packages/block-system/frameworks/solid` | the block editor, and what shows a text                              |
| **`graph-solid`**                                                  | `packages/graph-system/frameworks/solid` | the graph view                                                       |
| **`expressions`**                                                  | `packages/schema-system/expressions`     | the expression language                                              |
| **`host`**                                                         | `packages/host`                          | the functions a view can call, and the style rules of rows and cards |
| `design-types`, `drag`                                             | `packages/design-system/…`               | types; what is being dragged                                         |
| `block-shared`                                                     | `packages/block-system/shared`           | the format of a text, and how it is stored                           |
| `graph-core`, `graph-expanders`, `graph-layouts`, `graph-protocol` | `packages/graph-system/…`                | the graph without a screen                                           |
| `backend-shared`, `entities`, `query`, `optimism`                  | `packages/…`                             | what a record is, WE's own kinds, queries, writes on their way       |

The bold ones the browser imports; they need the others.

`host` is ours: WE has these two pieces inside of its app. Their source lies at WE's paths, unchanged, in
`packages/app-shell`, `module-system`, `schema-system/shared`, `templates`, `calendar` and `clock`. None of these is
published; `host` bundles what it needs of them ([its README](packages/host/README.md)). Also not published: `packages/cli`
prints the build's banner, `packages/e2e` finds Chrome for the browser tests.

Three things differ from a build of WE:

- The primitives carry only the icons that are named in this repository. Others are loaded from a CDN when they are drawn,
  unless the program gives its own with `setIconResolver`, as the Coasys Browser does.
- `AGENTS.md` files are written by a tool of WE that is not here. They come with a merge from WE.
- `bundles/` is empty, so the contrast test of the themes sees the built-in themes and not those of WE's example apps.

## Use them

Name each package by an alias. The imports then stay `@we/…`, which is also how the packages import each other:

```json
"dependencies": {
  "@we/tokens": "npm:@coasys/we-tokens@^0.1.0",
  "@we/primitives": "npm:@coasys/we-primitives@^0.1.0"
}
```

With Vite, `resolve.dedupe` should name `solid-js`. No package asks for a `@we/…` name without an alias: that scope on npm
is not ours.

## Change one

You need Node 24 (`.nvmrc`) and pnpm 10 (`packageManager`): `corepack enable` gives the right pnpm.

```sh
pnpm install
pnpm build                                   # the packages read each other's dist: build first
pnpm --filter @we/themes test                # one of them; then:
pnpm typecheck && pnpm test && pnpm lint && pnpm lint:css && pnpm format:check && pnpm check:we-props
pnpm --filter @we/primitives test:browser    # in Chrome. WE_CHROME and WE_CHROME_PATH name another one
```

Before you rename or remove anything, read [docs/contract.md](docs/contract.md). Keep a change small and where it
belongs, and do not move or reformat files: each such line is a conflict the next time we take from WE.

A new pull request goes to coasys/we unless you say otherwise, because GitHub proposes the repository a fork came from: choose
`coasys/we-coasys` as "base repository", or use `gh pr create -R coasys/we-coasys --base main`.

To try it in the browser before it is published, make this machine a registry for a moment:

```sh
node scripts/pack.mjs dist-packages
node scripts/registry.mjs dist-packages 4490
npm_config_registry=http://127.0.0.1:4490 pnpm install     # in the other project
```

Do not commit the lockfile that comes from this: it holds the checksums of your build.

## Take from WE

```sh
git remote add we https://github.com/coasys/we.git         # once
git fetch we dev && git branch -f upstream we/dev
git switch -c take-from-we main
scripts/take-from-we.sh
pnpm install && pnpm build && pnpm typecheck && pnpm test && pnpm lint
```

The script merges, and settles by itself what is always the same: folders we do not have stay away, also new ones
(`scripts/kept-from-we.txt` is the list of what we have), the files `packages/host` is built from come along, also when WE
adds one, this README stays, a `package.json` is merged by its keys, the
lockfile is made anew from WE's. It stops where both sides changed the same lines. Solve these, `git add` them, and run
`scripts/take-from-we.sh --continue`. When a package needs one that is not here, the script names it.

Look at what came with [docs/contract.md](docs/contract.md) beside it, and at a merge that changes a
`package.json`. Merge it as a merge: a squash would lose what git needs for the next time.

One change alone, before the rest: `git cherry-pick -x <commit>`.

## Give back

A change for WE begins at WE's line, so that nothing of ours goes along:

```sh
git switch -c fix/what-it-is upstream
git cherry-pick <commit of main>                           # paths and names are the same in both
git push <your fork of WE> fix/what-it-is                  # and a pull request to coasys/we, branch dev
```

So put what may interest WE in a commit of its own, without a change to `scripts/`, `.github/` or this README. When WE
has taken it, the next merge finds both sides the same.

## Publish

All packages have one version and are published together.

1. Set `VERSION` in `scripts/packages.mjs`, run `node scripts/packages.mjs --write && pnpm format`, commit, merge to `main`.
   While it begins with 0: a change that breaks something raises the middle number, any other the last one.
2. On GitHub: Actions > Publish > Run workflow, on `main`. Without the tick it only makes the packages, to look at.
   With it, it publishes those npm does not have yet, so a run that broke off can be started again.
3. In the browser: raise the versions, `pnpm install`, `pnpm dedupe`.

A published version cannot be changed or used again. `scripts/pack.mjs` writes the published names and aliases; the
source has none of them. `scripts/packages.mjs` is the one place for the repository's address, the names and the version.

### Set it up, once

No npm token is stored anywhere. npm trusts one workflow file of one repository instead ([trusted
publishing](https://docs.npmjs.com/trusted-publishers)). It can only trust it for a package that exists, so a person
publishes the first version. This person needs the right to publish in the npm organisation `coasys`, two-factor
login, Node 24 and npm 11.15 or later.

1. The environment `npm` is there already, on GitHub in `coasys/we-coasys` (Settings > Environments): it takes only the
   branch `main`, and a person has to approve each run that publishes.
2. The short way for steps 2 and 3: `bash scripts/first-upload.sh` (first with `--try`, which changes nothing). It uploads the
   packages a run on GitHub built. By hand it is, from a clean checkout of `main`:

   ```sh
   corepack enable && npm install --global npm@^11.15.0       # Node 24 may bring an older npm
   pnpm install --frozen-lockfile && pnpm build && pnpm test
   node scripts/pack.mjs dist-packages
   npm login
   (cd dist-packages && while read -r f <&3; do npm publish "./$f" --access public; done 3< order.txt)
   ```

3. Tell npm which workflow to trust. It asks for the second factor once, and offers to skip it for five minutes:

   ```sh
   for name in $(node scripts/packages.mjs --names); do
     npm trust github "$name" --repo coasys/we-coasys --file publish.yaml --env npm --allow-publish --yes
     sleep 2
   done
   ```

4. On npmjs.com, for each package: Settings > Publishing access > "Require two-factor authentication and disallow
   tokens". Trusted publishing goes on working.
5. `npm logout`.

A package that is new later needs steps 2 and 3 for itself. npm adds a proof of origin (provenance) to what the
workflow publishes, not to what a person publishes by hand.

## Licence

MIT, see [LICENSE](LICENSE). Copyright (c) 2025-2026 the contributors of WE.
