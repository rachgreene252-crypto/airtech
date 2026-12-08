#!/usr/bin/env bash
# First deploy, run once as the deploy user (no sudo) after server-setup.sh:
#
#   bash bootstrap.sh
#
# Clones the repository to /srv/airtech/repo, writes the settings file
# /srv/airtech/shared/airtech.env (if missing), installs the systemd user
# service and runs the first deploy.
set -euo pipefail
APP=/srv/airtech
REPO_URL="${REPO_URL:-https://github.com/rachgreene252-crypto/airtech.git}"
REF="${1:-main}"
export XDG_RUNTIME_DIR="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}"

[ -d "$APP/releases" ] || { echo "Run deploy/server-setup.sh (with sudo) first." >&2; exit 1; }

if [ ! -d "$APP/repo/.git" ]; then
  git clone --quiet "$REPO_URL" "$APP/repo"
fi
git -C "$APP/repo" fetch --quiet --prune origin

ENV_FILE="$APP/shared/airtech.env"
if [ ! -f "$ENV_FILE" ]; then
  # Private file, but only this file: a bare `umask 077` here would leak
  # into deploy.sh and make every release unreadable to nginx.
  ( umask 077; cat > "$ENV_FILE" ) <<EOF
# Airtech website settings (read at build and at runtime).
# After editing: bash $APP/repo/deploy/deploy.sh   (NEXT_PUBLIC_* need a rebuild)
#               or just: systemctl --user restart airtech   (everything else)
NEXT_PUBLIC_SITE_URL=https://www.airtech.com.np

# Enquiries: always saved here (JSON + attachments).
ENQUIRY_STORAGE_DIR=$APP/shared/enquiries

# Email delivery (fill in to have every enquiry emailed with attachments).
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
ENQUIRY_TO=info@airtech.com.np

# Optional webhook (Zapier/Make/CRM).
LEAD_WEBHOOK_URL=
EOF
  echo "Wrote $ENV_FILE"
fi

mkdir -p ~/.config/systemd/user
for unit in airtech.service airtech-autodeploy.service airtech-autodeploy.timer; do
  git -C "$APP/repo" show "origin/$REF:deploy/$unit" > ~/.config/systemd/user/$unit
done
systemctl --user daemon-reload
systemctl --user enable airtech >/dev/null

# deploy.sh comes from the ref being deployed, so this works before the
# deploy files are on main.
git -C "$APP/repo" show "$(git -C "$APP/repo" rev-parse --verify "origin/$REF^{commit}" 2>/dev/null || echo "$REF"):deploy/deploy.sh" > "$APP/shared/deploy.sh"
bash "$APP/shared/deploy.sh" "$REF"

# From now on, every new commit on main deploys itself within a few minutes.
systemctl --user enable --now airtech-autodeploy.timer >/dev/null
echo "Auto-deploy on: new commits on main go live within a few minutes."
