#!/usr/bin/env bash
# PR check: if shipped files changed vs the base branch, manifest.json "version" must go up,
# because AMO rejects a reused version. Usage: check-version.sh <base ref>, e.g. origin/main
set -euo pipefail
base=$1

# Shipped = what web-ext packages; test.js is the only .js file that doesn't ship
if git diff --quiet "$base"...HEAD -- '*.js' '*.html' '*.svg' manifest.json ':!test.js'; then
  echo "No extension files changed; version bump not needed"
  exit 0
fi

old=$(git show "$base":manifest.json | jq -r .version)
new=$(jq -r .version manifest.json)
top=$(printf '%s\n%s\n' "$old" "$new" | sort -V | tail -1)

# e.g. 0.2 -> 0.2 fails, 0.10 -> 0.9 fails (sort -V), 0.2 -> 0.3 passes
if [ "$new" = "$old" ] || [ "$top" != "$new" ]; then
  echo "::error file=manifest.json::Extension files changed: bump \"version\" above $old (it is $new)"
  exit 1
fi
echo "Version $old -> $new"
