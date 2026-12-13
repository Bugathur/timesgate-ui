#!/bin/sh
# Install as the user who owns the GitHub CLI credentials.
set -eu
cd "$(dirname "$0")/.."
project=$(pwd -P)
units="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
mkdir -p "$units"
cat > "$units/timesgate-github.service" <<UNIT
[Unit]
Description=Read personal pull request totals for Times Gate
[Service]
Type=oneshot
UMask=0077
Environment=TZ=Europe/Moscow
WorkingDirectory=$project
ExecStart=/bin/bash -lc 'exec "$(command -v node)" scripts/github-counts.cjs'
TimeoutStartSec=150
UNIT
cat > "$units/timesgate-github.timer" <<'UNIT'
[Unit]
Description=Refresh GitHub totals every ten minutes
[Timer]
OnStartupSec=10
OnUnitInactiveSec=10min
[Install]
WantedBy=timers.target
UNIT
systemctl --user daemon-reload
systemctl --user enable --now timesgate-github.timer
systemctl --user start --no-block timesgate-github.service
