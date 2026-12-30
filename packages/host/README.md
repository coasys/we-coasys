# @we/host

What a program that shows WE's views lends them. Two entries:

- `@we/host/functions`: `catalogFunctions`, every function a view can call by name beside the core library of
  `@we/expressions`: `today`, `can`, `signalTally`, `calendarMonth`, … A view in a space may call any of them, so all are here.
- `@we/host/interop`: `injectDSInteropStyles()`, the style rules the layout components need for hover, focus and widths.

This package is ours. WE has these two pieces inside of its app. Their source stays at WE's paths, unchanged, so that a
merge from WE reaches it; here are only the entries, the build and the tests. `sources.mjs` names WE's side of the entries.
`scripts/take-from-we.sh` finds the files that belong to them, also when WE adds one.

The build bundles what is of no use to anybody else: those files, and the small packages `calendar` and `clock`, which are
not published. Everything else stays an import.

WE's own tests of these files run here with ours: those that need nothing but what this repository has.
