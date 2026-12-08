#!/usr/bin/env bash
# Run every 2 minutes by airtech-autodeploy.timer (a systemd user timer):
# if GitHub's main has a commit the server isn't running yet, deploy it.
#
# The server only pulls from the public repository, so GitHub holds no
# key or password for this server. A commit that fails to deploy is
# remembered and skipped until main moves on, so a broken build isn't
# retried every 2 minutes.
set -euo pipefail
APP=/srv/airtech
REPO="$APP/repo"
BRANCH="${AUTO_DEPLOY_BRANCH:-main}"
FAILED="$APP/shared/auto-deploy.failed"

# Hold the deploy lock before touching the repo checkout (deploy.sh may be
# running from it); deploy.sh below then knows the lock is already held.
exec 9>"$APP/shared/deploy.lock"
flock -n 9 || exit 0
export AIRTECH_DEPLOY_LOCKED=1

git -C "$REPO" fetch --quiet --prune origin
target="$(git -C "$REPO" rev-parse "origin/$BRANCH")"
current="$(cat "$APP/current/REVISION" 2>/dev/null || true)"

[ "$target" = "$current" ] && exit 0
if [ -f "$FAILED" ] && [ "$(cat "$FAILED")" = "$target" ]; then exit 0; fi

echo "$(date -u +%FT%TZ) deploying ${target:0:7} (running ${current:0:7})"
# The repo checkout only supplies deploy.sh; builds come from git archive.
git -C "$REPO" checkout --quiet --force --detach "$target"
if bash "$REPO/deploy/deploy.sh" "$target"; then
  rm -f "$FAILED"
else
  status=$?
  echo "$target" > "$FAILED"
  exit "$status"
fi
