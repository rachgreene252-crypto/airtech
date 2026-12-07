#!/usr/bin/env bash
# Deploy a version of the site. Run on the server as the deploy user (no sudo):
#
#   bash /srv/airtech/repo/deploy/deploy.sh            # latest main
#   bash /srv/airtech/repo/deploy/deploy.sh <branch|tag|commit>
#
# Builds the new version in its own folder next to the live one, switches
# over in one step, checks it answers, and rolls back automatically if it
# doesn't. Keeps the last 3 versions; old build files stay available so
# visitors mid-session don't hit missing scripts.
set -euo pipefail
# nginx (www-data) serves .next/static and public/ straight from the release.
umask 022

REF="${1:-main}"
APP=/srv/airtech
REPO="$APP/repo"
ENV_FILE="$APP/shared/airtech.env"
export XDG_RUNTIME_DIR="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}"

log() { printf '\n==> %s\n' "$*"; }

log "Fetching $REF"
git -C "$REPO" fetch --prune --tags origin
SHA="$(git -C "$REPO" rev-parse --verify "origin/$REF^{commit}" 2>/dev/null || git -C "$REPO" rev-parse --verify "$REF^{commit}")"
RELEASE="$APP/releases/$(date -u +%Y%m%d-%H%M%S)-${SHA:0:7}"
PREVIOUS="$(readlink -f "$APP/current" 2>/dev/null || true)"
echo "commit $SHA -> $RELEASE"

log "Exporting source"
mkdir -p "$RELEASE"
git -C "$REPO" archive "$SHA" | tar -x -C "$RELEASE"
echo "$SHA" > "$RELEASE/REVISION"

log "Installing dependencies"
cd "$RELEASE"
npm ci --no-audit --no-fund --loglevel=error

log "Building"
set -a; . "$ENV_FILE"; set +a
NEXT_TELEMETRY_DISABLED=1 npm run build

# Keep the previous version's hashed assets so open tabs keep working.
if [ -n "$PREVIOUS" ] && [ -d "$PREVIOUS/.next/static" ]; then
  cp -Rn "$PREVIOUS/.next/static/." "$RELEASE/.next/static/" 2>/dev/null || true
fi

log "Switching to the new version"
ln -sfn "$RELEASE" "$APP/current.new" && mv -T "$APP/current.new" "$APP/current"
systemctl --user restart airtech

healthy() {
  for _ in $(seq 1 30); do
    code="$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/ || true)"
    [ "$code" = "200" ] && return 0
    sleep 2
  done
  return 1
}

if healthy; then
  echo "Live: $(cat "$APP/current/REVISION")"
else
  echo "New version did not answer; rolling back." >&2
  if [ -n "$PREVIOUS" ]; then
    ln -sfn "$PREVIOUS" "$APP/current.new" && mv -T "$APP/current.new" "$APP/current"
    systemctl --user restart airtech
    healthy && echo "Rolled back to $(cat "$APP/current/REVISION" 2>/dev/null || echo previous)." >&2
  fi
  exit 1
fi

log "Cleaning up old versions (keeping 3)"
ls -1dt "$APP"/releases/*/ | tail -n +4 | xargs -r rm -rf

log "Warming page and image caches in the background"
nohup bash "$RELEASE/deploy/warm-cache.sh" >"$APP/shared/warm-cache.log" 2>&1 &
echo "Done."
