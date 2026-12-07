#!/usr/bin/env bash
# One-time server setup for the Airtech website on Ubuntu 24.04.
# Run as root (sudo). Safe to run again: every step checks before it acts.
#
#   sudo bash server-setup.sh
#
# What it does:
#   - installs nginx, certbot, git, Node.js (NodeSource), fail2ban, ufw
#   - firewall: only SSH, HTTP and HTTPS open
#   - 2 GB swap (Next.js builds on a 4 GB machine)
#   - /srv/airtech owned by the deploy user, who builds and runs the site
#     as a systemd *user* service (no root needed to deploy or restart)
#   - nginx site: serves the app on the server IP straight away and on the
#     domain once DNS points here
#   - a timer that waits for DNS, then gets a Let's Encrypt certificate,
#     switches nginx to HTTPS (www canonical) and turns itself off
set -euo pipefail

DEPLOY_USER="${DEPLOY_USER:-airtech}"
DOMAIN="${DOMAIN:-airtech.com.np}"
SERVER_IP="${SERVER_IP:-103.233.58.136}"
NODE_MAJOR="${NODE_MAJOR:-26}"
APP_DIR=/srv/airtech
SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

[ "$(id -u)" -eq 0 ] || { echo "Run with sudo." >&2; exit 1; }
id "$DEPLOY_USER" >/dev/null 2>&1 || { echo "User $DEPLOY_USER does not exist." >&2; exit 1; }
export DEBIAN_FRONTEND=noninteractive

echo "==> Packages"
apt-get update -q
apt-get install -y -q ca-certificates curl gnupg git nginx certbot ufw fail2ban dnsutils rsync

if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" != "$NODE_MAJOR" ]; then
  echo "==> Node.js $NODE_MAJOR"
  curl -fsSL "https://deb.nodesource.com/setup_${NODE_MAJOR}.x" | bash -
  apt-get install -y -q nodejs
fi
node -v && npm -v

echo "==> Swap"
if ! swapon --show | grep -q .; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "==> Firewall"
ufw allow OpenSSH >/dev/null
ufw allow 'Nginx Full' >/dev/null
ufw --force enable >/dev/null
ufw status | sed -n '1,12p'

echo "==> fail2ban (SSH brute-force protection)"
cat > /etc/fail2ban/jail.d/airtech-sshd.conf <<'EOF'
[sshd]
enabled = true
maxretry = 5
findtime = 10m
bantime = 1h
EOF
systemctl enable --now fail2ban >/dev/null
systemctl restart fail2ban

echo "==> App directory and user service"
install -d -o "$DEPLOY_USER" -g "$DEPLOY_USER" -m 755 "$APP_DIR" "$APP_DIR/releases" "$APP_DIR/shared"
install -d -o "$DEPLOY_USER" -g "$DEPLOY_USER" -m 750 "$APP_DIR/shared/enquiries"
# Lets the deploy user's systemd services run at boot without a login.
loginctl enable-linger "$DEPLOY_USER"

echo "==> nginx"
install -d -m 755 /var/www/certbot
install -m 644 "$SRC_DIR/nginx/airtech-http.conf" /etc/nginx/sites-available/airtech-http.conf
install -m 644 "$SRC_DIR/nginx/airtech-https.conf" /etc/nginx/sites-available/airtech-https.conf.disabled
install -m 644 "$SRC_DIR/nginx/airtech-common.inc" /etc/nginx/snippets/airtech-common.inc
install -m 644 "$SRC_DIR/nginx/airtech-limits.conf" /etc/nginx/conf.d/airtech-limits.conf
rm -f /etc/nginx/sites-enabled/default
# Until HTTPS is live, serve plain HTTP on the IP and the domain.
if [ ! -e /etc/nginx/sites-enabled/airtech-https.conf ]; then
  ln -sfn /etc/nginx/sites-available/airtech-http.conf /etc/nginx/sites-enabled/airtech.conf
fi
nginx -t
systemctl enable --now nginx >/dev/null
systemctl reload nginx

echo "==> Automatic HTTPS once DNS points here"
install -m 755 "$SRC_DIR/enable-https.sh" /usr/local/sbin/airtech-enable-https
cat > /etc/systemd/system/airtech-https.service <<EOF
[Unit]
Description=Airtech: get a TLS certificate once DNS points at this server
After=network-online.target nginx.service

[Service]
Type=oneshot
Environment=DOMAIN=$DOMAIN SERVER_IP=$SERVER_IP
ExecStart=/usr/local/sbin/airtech-enable-https
EOF
cat > /etc/systemd/system/airtech-https.timer <<'EOF'
[Unit]
Description=Airtech: retry HTTPS setup every 5 minutes until it succeeds

[Timer]
OnBootSec=2min
OnUnitActiveSec=5min

[Install]
WantedBy=timers.target
EOF
systemctl daemon-reload
if [ ! -e /etc/nginx/sites-enabled/airtech-https.conf ]; then
  systemctl enable --now airtech-https.timer >/dev/null
fi

echo
echo "Server setup complete."
echo "Next, as $DEPLOY_USER (no sudo): bash deploy/bootstrap.sh"
