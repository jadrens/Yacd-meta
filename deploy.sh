#!/usr/bin/env bash
# Build the dashboard and deploy it to $SERVER:$REMOTE_DIR
set -euo pipefail

SERVER="${SERVER:-hkal1.koi.ci}"
REMOTE_DIR="${REMOTE_DIR:-/var/www/cdash}"
ARCHIVE="cdash-$(date +%Y%m%d%H%M%S).tar.gz"

cd "$(dirname "$0")"

echo ">> building"
bun install --frozen-lockfile
bun run build

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
tar -czf "$tmp/$ARCHIVE" -C public .

echo ">> uploading $ARCHIVE to $SERVER:/tmp"
scp "$tmp/$ARCHIVE" "$SERVER:/tmp/$ARCHIVE"

echo ">> extracting to $SERVER:$REMOTE_DIR"
# -t so sudo can prompt for a password; old files are cleared since asset names are hashed.
# Chained with && (no `set -e`) so it also works when the remote login shell is fish.
ssh -t "$SERVER" "sudo mkdir -p '$REMOTE_DIR' \
  && sudo find '$REMOTE_DIR' -mindepth 1 -delete \
  && sudo tar -xzf '/tmp/$ARCHIVE' -C '$REMOTE_DIR' --no-same-owner \
  && rm -f '/tmp/$ARCHIVE'"

echo ">> done"
