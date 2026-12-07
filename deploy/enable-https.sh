#!/usr/bin/env bash
# Runs every 5 minutes (airtech-https.timer) until it succeeds:
#   1. checks that DOMAIN and www.DOMAIN both resolve to SERVER_IP
#   2. gets a Let's Encrypt certificate for both (webroot challenge)
#   3. switches nginx to the HTTPS config (www canonical) and reloads
#   4. disables its own timer
# Certificates renew automatically through certbot's own timer, which
# reloads nginx after each renewal.
set -euo pipefail
DOMAIN="${DOMAIN:-airtech.com.np}"
SERVER_IP="${SERVER_IP:-103.233.58.136}"

if [ -e /etc/nginx/sites-enabled/airtech-https.conf ]; then
  echo "HTTPS already enabled."; systemctl disable --now airtech-https.timer 2>/dev/null || true; exit 0
fi

for name in "$DOMAIN" "www.$DOMAIN"; do
  # Ask public resolvers, not the local cache, what the world sees.
  got="$(dig +short A "$name" @1.1.1.1 | tail -n1)"
  got2="$(dig +short A "$name" @8.8.8.8 | tail -n1)"
  if [ "$got" != "$SERVER_IP" ] || [ "$got2" != "$SERVER_IP" ]; then
    echo "Waiting for DNS: $name -> ${got:-none}/${got2:-none} (want $SERVER_IP)"; exit 0
  fi
done

echo "DNS points here. Requesting certificate."
certbot certonly --webroot -w /var/www/certbot \
  -d "www.$DOMAIN" -d "$DOMAIN" \
  --cert-name "$DOMAIN" \
  --non-interactive --agree-tos --register-unsafely-without-email \
  --deploy-hook "systemctl reload nginx"

ln -sfn /etc/nginx/sites-available/airtech-https.conf.disabled /etc/nginx/sites-enabled/airtech-https.conf
rm -f /etc/nginx/sites-enabled/airtech.conf
if nginx -t; then
  systemctl reload nginx
  systemctl disable --now airtech-https.timer
  echo "HTTPS enabled for https://www.$DOMAIN"
else
  # Never leave nginx broken: go back to plain HTTP.
  rm -f /etc/nginx/sites-enabled/airtech-https.conf
  ln -sfn /etc/nginx/sites-available/airtech-http.conf /etc/nginx/sites-enabled/airtech.conf
  systemctl reload nginx
  echo "nginx rejected the HTTPS config; reverted to HTTP." >&2; exit 1
fi
