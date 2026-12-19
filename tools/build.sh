#!/bin/sh
# Packs what the TV needs into dist/abyss-<version>.zip and prints its size,
# its sha256 and what the catalog's registry.json entry needs.
#
# First runs tools/check.js (launcher.json, translations, files, ES5) and stops
# if anything is wrong.
set -e
cd "$(dirname "$0")/.."

for tool in node zip sha256sum; do
  command -v "$tool" >/dev/null 2>&1 || { echo "build.sh needs $tool" >&2; exit 1; }
done

node tools/check.js

version=$(node -p "require('./launcher.json').version")
name="abyss-$version"
zipfile="dist/$name.zip"

# Packed from a copy of exactly the files the TV needs.
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
mkdir "$stage/bg"
cp index.html launcher.json "$stage/"
cp bg/*.jpg "$stage/bg/"

mkdir -p dist
rm -f "$zipfile"
# -X leaves out extra file attributes the TV has no use for.
(cd "$stage" && zip -qrX - index.html launcher.json bg) > "$zipfile"

size=$(wc -c < "$zipfile")
sha=$(sha256sum "$zipfile" | cut -d' ' -f1)
echo "$zipfile  $(( (size + 1023) / 1024 )) KB"
echo "sha256 $sha"

# What still stands between this zip and the catalog.
if [ -n "$(git status --porcelain 2>/dev/null)" ]; then
  echo "warning: uncommitted changes: this zip is not what the repository holds" >&2
fi
if git rev-parse -q --verify "refs/tags/v$version" >/dev/null 2>&1; then
  echo "warning: tag v$version already exists: raise the version in launcher.json for a new release" >&2
fi
echo
echo "For the catalog's registry.json entry: attach $name.zip to release v$version, then"
echo "  sha256:   $sha"
echo "  requires: $(node -p "JSON.stringify(require('./launcher.json').requires)")"
