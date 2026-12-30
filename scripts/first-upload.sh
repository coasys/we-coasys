#!/usr/bin/env bash
# Uploads the first version of the 20 @coasys/we-* packages to npm, then tells npm to trust our GitHub workflow.
# The packages are those that GitHub built and tested: https://github.com/coasys/we-coasys/actions/runs/52809081610
# Run it again if it stops: it goes on where it was.   Try it without changing anything:  bash scripts/first-upload.sh --try
set -euo pipefail
npm_() { npx -y npm@11.21.3 "$@"; }
dry=(); [ "${1:-}" = --try ] && dry=(--dry-run)
dir=$(mktemp -d); trap 'rm -rf "$dir"' EXIT
echo "1/4 Fetching the packages from GitHub"
gh run download 52809081610 -R coasys/we-coasys -n packages -D "$dir"
cd "$dir"; mapfile -t files < order.txt; [ "${#files[@]}" = 20 ] || { echo "Expected 20 packages, got ${#files[@]}"; exit 1; }
name() { local n=${1#coasys-}; echo "@coasys/${n%-0.1.0.tgz}"; }
if [ ${#dry[@]} = 0 ]; then
  echo "2/4 Signing in to npm"; npm_ whoami 2>/dev/null || npm_ login
fi
echo "3/4 Uploading. When npm asks for the second factor, choose to skip it for five minutes."
for f in "${files[@]}"; do
  if [ -n "$(npm_ view "$(name "$f")@0.1.0" version 2>/dev/null || true)" ]; then echo "  $(name "$f") is there"; continue; fi
  npm_ publish "./$f" --access public "${dry[@]}"
done
echo "4/4 Trusting the workflow publish.yaml of coasys/we-coasys"
[ ${#dry[@]} = 0 ] || { echo "Try is over: nothing was changed."; exit 0; }
for f in "${files[@]}"; do
  npm_ trust github "$(name "$f")" --repo coasys/we-coasys --file publish.yaml --env npm --allow-publish --yes || bad+=("$(name "$f")")
  sleep 2
done
[ -z "${bad:-}" ] || { echo "Not set for (or set already): ${bad[*]}"; exit 1; }
echo "Done. Tell Data. To sign out: npm logout"
