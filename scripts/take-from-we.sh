#!/usr/bin/env bash
# Take WE's changes: merge the branch `upstream`, which is WE's dev as it is, into the branch one is on.
#
#   git fetch we dev && git branch -f upstream we/dev     # first: `we` is the remote coasys/we
#   scripts/take-from-we.sh [ref]                         # upstream, unless another is named
#   scripts/take-from-we.sh --continue                    # after a conflict was solved and `git add`ed
#
# By itself it settles: what we do not have (scripts/kept-from-we.txt) stays away, whether WE changed it or made it
# new; the README is ours; a package.json is merged by its keys; the lockfile is WE's, made to fit the packages here.
# It stops at a file both sides changed. `git merge --abort` takes everything back.
set -euo pipefail
cd "$(dirname "$0")/.."
die() { echo "take-from-we: $*" >&2; exit 1; }

list=$(mktemp -d)
trap 'rm -rf "$list"' EXIT

if [ "${1:-}" != --continue ]; then
  ref=${1:-upstream}
  git rev-parse -q --verify "$ref^{commit}" >/dev/null || die "there is no $ref"
  [ "$(git branch --show-current)" != upstream ] || die "upstream is WE's: change to another branch"
  [ -z "$(git status --porcelain)" ] || die "there are changes that are not committed"
  if git merge-base --is-ancestor "$ref" HEAD; then echo "nothing new in $ref"; exit 0; fi
  git merge-base HEAD "$ref" >/dev/null || die "$ref has no history in common with this branch"
  echo "taking $(git rev-list --count --no-merges "HEAD..$ref") commits of $ref"
  # A folder WE moved is not guessed at: most folders of WE look moved or gone from here.
  git -c merge.directoryRenames=false -c rerere.enabled=false merge --no-commit --no-ff "$ref" >"$list/merge.log" 2>&1 || true
  git rev-parse -q --verify MERGE_HEAD >/dev/null || { cat "$list/merge.log" >&2; die "git did not begin the merge"; }
  base=$(git merge-base HEAD MERGE_HEAD)

  # 0. What packages/host is built from, there and here: WE may have given it a new file, or one less.
  node scripts/host-files.mjs MERGE_HEAD >"$list/host" ||
    { git merge --abort; die "packages/host/sources.mjs no longer fits this commit of WE: see above, and change it first"; }
  node scripts/host-files.mjs HEAD >"$list/host.before"

  # 1. What we do not have stays away: deleted here and changed there, or new there and not on the list.
  git ls-files | sort -u >"$list/index"
  git ls-tree -r --name-only HEAD | sort >"$list/ours"
  comm -23 "$list/index" "$list/ours" >"$list/new"
  git ls-tree -r --name-only "$base" | sort >"$list/base"
  { grep -vE '^(#|$)' scripts/kept-from-we.txt; cat "$list/host"; } >"$list/kept"
  awk 'NR==FNR { if ($0 ~ /\/$/) dir[++n]=$0; else file[$0]; next }
    { ok = ($0 in file); for (i=1; i<=n && !ok; i++) ok = (index($0, dir[i]) == 1); if (!ok) print }' \
    "$list/kept" "$list/new" >"$list/away"
  sort "$list/host" >"$list/host.sorted"
  comm -12 "$list/new" "$list/base" | comm -23 - "$list/host.sorted" >>"$list/away" # on the list, and we took it out
  comm -13 "$list/host.sorted" <(sort "$list/host.before") >>"$list/away"           # packages/host needs it no more
  sort -u -o "$list/away" "$list/away"
  if [ -s "$list/away" ]; then git rm -rqf --ignore-unmatch --pathspec-from-file="$list/away" >/dev/null; fi
  echo "stays away: $(wc -l <"$list/away") files"

  while read -r f; do
    git checkout -q MERGE_HEAD -- "$f"
    echo "packages/host needs one more: $f"
  done < <(comm -23 "$list/host.sorted" "$list/ours")

  # 2. The README is ours.
  git checkout -q HEAD -- README.md

  # 3. Each package.json both sides changed.
  git diff --name-only "$base" HEAD -- '*package.json' | sort >"$list/a"
  git diff --name-only "$base" MERGE_HEAD -- '*package.json' | sort >"$list/b"
  bad=
  for f in $(comm -12 "$list/a" "$list/b"); do
    git cat-file -e "HEAD:$f" 2>/dev/null && git cat-file -e "MERGE_HEAD:$f" 2>/dev/null || continue
    git show "$base:$f" >"$list/x" 2>/dev/null || echo '{}' >"$list/x"
    git show "HEAD:$f" >"$list/y"
    git show "MERGE_HEAD:$f" >"$list/z"
    if node scripts/merge-package-json.mjs "$list/x" "$list/y" "$list/z" "$f" && node_modules/.bin/prettier --log-level warn --write "$f"; then git add "$f"; else bad="$bad $f"; fi
  done

  # 4. The lockfile: WE's, so that the versions are the ones WE runs. It is made to fit below.
  git checkout -q MERGE_HEAD -- pnpm-lock.yaml

  left="$(git diff --name-only --diff-filter=U; for f in $bad; do echo "$f"; done)"
  left=$(sort -u <<<"$left" | sed '/^$/d')
  if [ -n "$left" ]; then
    echo "both changed these:"
    sed 's/^/  /' <<<"$left"
    # A file whose keys conflict holds ours, and has to be looked at like the others.
    echo "solve them, git add them, then: scripts/take-from-we.sh --continue"
    exit 1
  fi
else
  git rev-parse -q --verify MERGE_HEAD >/dev/null || die "no merge is going on"
  [ -z "$(git diff --name-only --diff-filter=U)" ] || die "not solved yet: $(git diff --name-only --diff-filter=U | tr '\n' ' ')"
fi

# A package of ours may need one now that is not here: this names it.
node scripts/packages.mjs || die "see above. A package that is missing: scripts/kept-from-we.txt says how to have it. Then --continue"
HUSKY=0 pnpm install --lockfile-only --no-frozen-lockfile --ignore-scripts >"$list/pnpm.log" 2>&1 || { cat "$list/pnpm.log" >&2; die "the lockfile could not be made. Then --continue"; }
git add pnpm-lock.yaml
git diff --quiet || die "not added yet: $(git diff --name-only | tr '\n' ' ')"
HUSKY=0 git -c rerere.enabled=false commit -q -m "Take WE's changes up to $(git rev-parse --short MERGE_HEAD)"
git diff --stat=100 HEAD^1 HEAD | tail -25
echo "merged. Now: pnpm install && pnpm build && pnpm typecheck && pnpm test && pnpm lint"
