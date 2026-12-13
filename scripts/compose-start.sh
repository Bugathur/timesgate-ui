#!/bin/sh
set -eu
mkdir -p runtime/data runtime/uploads runtime/plugins
# Seed only missing built-ins; preserve installed plugins and local edits.
for dir in plugins/*; do
  [ -d "$dir" ] || continue
  target="runtime/$dir"
  [ -e "$target" ] || cp -a "$dir" "$target"
done
docker compose up -d --build
