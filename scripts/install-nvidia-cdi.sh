#!/usr/bin/env bash
set -euo pipefail
sudo -v
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
repo=https://nvidia.github.io/libnvidia-container
key=/usr/share/keyrings/nvidia-container-toolkit-keyring.gpg
curl -fsSL "$repo/gpgkey" | gpg --dearmor > "$tmp/key"
sudo install -m 0644 "$tmp/key" "$key"
printf 'deb [signed-by=%s] %s/stable/deb/$(ARCH) /\n' "$key" "$repo" > "$tmp/repo.list"
sudo install -m 0644 "$tmp/repo.list" /etc/apt/sources.list.d/nvidia-container-toolkit.list
sudo apt-get update
sudo apt-get install --no-remove nvidia-container-toolkit
sudo systemctl restart nvidia-cdi-refresh.service
nvidia-ctk cdi list
docker run --rm --pull=never --network none --device nvidia.com/gpu=0 tg-render:gpu node -e 'console.log(require("./renderer/egl.node").init(require("fs").readFileSync("renderer/compute.glsl","utf8")))'
