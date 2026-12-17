#!/bin/sh
# Packs what the TV needs into dist/abyss-<version>.zip and prints its sha256 for registry.json.
set -e
cd "$(dirname "$0")/.."
version=$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' launcher.json)
mkdir -p dist
rm -f "dist/abyss-$version.zip"
zip -qr "dist/abyss-$version.zip" index.html launcher.json bg/*.jpg
sha256sum "dist/abyss-$version.zip"
