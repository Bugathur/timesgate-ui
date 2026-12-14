#!/bin/bash
# Standalone render lab. Never attach the host network, plugins, credentials or state.
set -eu
backend=${1:?cpu or gpu}
shift
args=()
case "$backend" in
  cpu) ;;
  gpu) args+=(--device nvidia.com/gpu=0) ;;
  *) exit 2 ;;
esac
exec docker run --rm --network none --cap-drop ALL --security-opt no-new-privileges \
  -e TG_DEVICE_ENABLED=0 -e TG_RENDER_FALLBACK=off "${args[@]}" "tg-render:$backend" "$@"
