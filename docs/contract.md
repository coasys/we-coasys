# What must stay the same

A view, a theme and a record made in one program are read in the other: the Coasys Browser and WE. They have no version in
common and are not updated together. What they do have in common are the names and forms on this page.

**The rule for all of it: add, do not rename, do not remove, do not give an old name a new meaning.** What is new has to
be something the other program can leave out without harm. What really has to change goes to WE first ([README](../README.md),
"Give back") and comes back with the next merge. The test column says what fails here when a name changes. Where it says
"nothing", only a person can notice.

## Elements and their properties

Views name them in their text: `we-button`, `variant`, `tone`.

| What                                                                                     | Where                                                                                                                             | Test                                             |
| ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Element names, all `we-…`                                                                | `@customElement('we-…')` in each file of `packages/design-system/3-primitives/src/primitives/`                                    | in part: the tests of the element                |
| Properties of one element, their values and defaults                                     | `@property` in the same file; shared types in `packages/design-system/3-primitives/src/types.ts`                                  | in part: the tests of the element                |
| Properties all of them share (`p`, `bg`, `radius`, `hover`, …)                           | `DesignSystemProps` in `packages/design-system/types/src/index.ts`; what they become: `packages/design-system/utils/src/index.ts` | `utils/src/dsProps.test.ts`, `propReach.test.ts` |
| Parts a theme can style from outside (`::part(…)`)                                       | `PUBLIC_PARTS` in `packages/design-system/3-primitives/src/parts.ts`                                                              | `3-primitives/src/parts.test.ts`                 |
| Events an element sends, and their `detail`                                              | the `CustomEvent`s in the same files as the elements                                                                              | in part: the tests of the element                |
| Components a view can name (`Column`, `Row`, `Card`, `SignalControl`, …) and their props | exports of `packages/design-system/4-components/src/frameworks/solid/index.ts`                                                    | in part: the tests of the component              |
| `BlockComposer`, `BlockRenderer`, `GraphView` and their props                            | `packages/block-system/shared/src/types.ts`; `packages/graph-system/frameworks/solid/src/GraphView.solid.tsx`                     | in part                                          |

## Colours and sizes by name

Themes set them, views and stylesheets read them.

| What                                                                   | Where                                                                                                                                 | Test                                                                                 |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Role names: `surfaceRaised`, in CSS `--we-role-surface-raised`         | `role` in `packages/design-system/1-tokens/src/role.ts`; those of the colour families (`accentSoft`, …) in `familyRoles.ts` beside it | snapshot in `1-tokens/scripts/generate-css.test.ts`                                  |
| Colour families and tones: `accent`, `success`, the hues               | `packages/design-system/1-tokens/src/families.ts`                                                                                     | the same snapshot                                                                    |
| Steps: `--we-space-400`, `--we-size-…`, `--we-radius-…`, `--we-font-…` | `space.ts`, `size.ts`, `border.ts`, `font.ts` … in `packages/design-system/1-tokens/src/`                                             | the same snapshot; `3-primitives/src/tokenNames.test.ts` for those the elements read |
| How a name becomes a CSS variable                                      | `packages/design-system/1-tokens/scripts/generate-css.ts`                                                                             | the same snapshot                                                                    |
| Type roles and keys for one component (`button`, `card`, …)            | `packages/design-system/1-tokens/src/componentTheme.ts`                                                                               | `2-themes/src/componentStyles.test.ts`                                               |

A look at the snapshot (`1-tokens/scripts/__snapshots__/`) in a merge from WE shows every variable that came or went.

## Themes

A theme is JSON and is stored in a space, so old ones never go away.

| What                                                | Where                                                                                                       | Test                               |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| Every setting a theme can have                      | `ThemeOverrides` in `packages/design-system/2-themes/src/overrides.ts`                                      | `2-themes/src/reference.test.ts`   |
| The version, `schemaVersion`: **7**                 | `THEME_SCHEMA_VERSION` in `packages/design-system/2-themes/src/migrate.ts`. It is counted from `MIGRATIONS` | `2-themes/src/migrate.test.ts`     |
| How an old theme is brought to the version of today | `MIGRATIONS` in the same file. Everything stored comes in through `parseOverrides`                          | `2-themes/src/migrate.test.ts`     |
| Which CSS a theme may bring                         | `packages/design-system/2-themes/src/sanitiseCss.ts`                                                        | `2-themes/src/sanitiseCss.test.ts` |

**Never add a migration here that WE does not have.** The version is only a number: a step 8 of ours and a step 8 of WE
would be two different ones under one name, and a theme that had one of them would never get the other. The step is made in
WE and comes with a merge. A theme of a higher version than the program knows is left as it is, and drawn as far as it is
understood.

## Data

Records are links in a space, for all programs that open it. A name that changes makes every record written before it
unreadable.

| What                                                               | Where                                                                                          | Test                                                                      |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Kinds: `we://TextBlock`, `we://Space`, …                           | `CORE_MANIFEST` in `packages/entities/src/manifest/index.ts`, one file for each kind beside it | in part: `packages/entities/tests/`                                       |
| Fields and relations: `predicate: 'we://text'`, and their defaults | the file of the kind; those every kind has in `shared.ts` there                                | in part: `packages/entities/tests/`                                       |
| Links that code names itself: `we://child`, `we://mention`, …      | `PREDICATES` in `packages/entities/src/constants.ts`                                           | nothing                                                                   |
| How a name is made for a kind or a field that gives none           | `packages/backend-system/shared/src/recordIris.ts`                                             | `recordIriVectors.test.ts` beside it, against vectors WE's backends share |
| Allowed values: `kind: 'call'`, `source: 'spoken'`, task states    | `options` and `values` in the file of the kind                                                 | nothing                                                                   |
| Ids worked out from what a record is, so that two people make one  | `packages/entities/src/operations/ids.ts`                                                      | `packages/entities/tests/operations.test.ts`                              |

`src/manifest/types.ts` is written from these files: `pnpm --filter @we/entities generate:types`.

The Coasys Browser does not read this package for its data. It has these names itself, in `web/src/ad4m/we.ts` and
`trees/bundles`. A kind that changes in WE has to be looked at there too.

## Texts: the block format

What the editor writes and both programs show.

| What                                                                                                                   | Where                                               | Test                                                       |
| ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | ---------------------------------------------------------- |
| The form of a block: `_type`, `_key`, `text`, `marks`, `style`, `listItem`, `level`; Portable Text with additions      | `packages/block-system/shared/src/content.ts`       | `packages/block-system/shared/tests/content.test.ts`       |
| Marks: `strong`, `em`, `underline`, `strike`, `code`; `link`, `mention`, `nodeLink`. Places are counted in code points | `packages/block-system/shared/src/marks.ts`         | the same                                                   |
| Which `_type` is which kind of record: `block` is `TextBlock`, `collection` is `CollectionBlock`                       | `packages/block-system/shared/src/core-blocks.ts`   | `packages/block-system/shared/tests/serialization.test.ts` |
| How a text is stored: its records, and the whole once more as a file, `editor-state.json`, at `editorState`            | `packages/block-system/shared/src/serialization.ts` | `packages/block-system/shared/tests/serialization.test.ts` |

Plain text without `marks` is a whole text too: other programs write it so.

## Expressions

Views calculate with them. The grammar is closed, in WE as well: something new is a function, never an operator.

| What                         | Where                                                          | Test                              |
| ---------------------------- | -------------------------------------------------------------- | --------------------------------- |
| Grammar                      | `packages/schema-system/expressions/src/parser.ts`, `lexer.ts` | `expressions.test.ts` beside them |
| Functions and what they give | `packages/schema-system/expressions/src/functions.ts`          | the same                          |

The Coasys Browser calculates most of it in Rust (`crates/we-expr`), and has WE's vectors for that in its own repository.

## Functions of the program

A view calls them like the others: `today({ days: 7 })`, `can(…)`, `signalTally(…)`. The browser hands every name it does not
know itself to them, for a view from a stranger as well. So all 38 are there, and none may go.

| What                    | Where                                                                                                | Test                                |
| ----------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------- |
| Their names             | `catalogFunctions` in `packages/app-shell/src/shared/sources/index.ts`, published by `packages/host` | `packages/host/tests/names.test.ts` |
| What they take and give | one file for each beside it                                                                          | most: `packages/app-shell/tests/`   |

## When taking from WE

```sh
git diff main...take-from-we -- packages/entities/src/manifest packages/entities/src/constants.ts \
  packages/block-system/shared/src/{content,marks,core-blocks,serialization}.ts \
  packages/design-system/2-themes/src/{migrate,overrides}.ts packages/design-system/1-tokens/scripts/__snapshots__ \
  packages/design-system/3-primitives/src/parts.ts packages/design-system/types/src \
  packages/app-shell/src/shared/sources
```

A line that goes away there is a question to answer before the merge is published.
