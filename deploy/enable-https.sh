#!/usr/bin/env bash
# Runs every 5 minutes (airtech-https.timer) until it succeeds:
#   1. checks that DOMAIN and www.DOMAIN both point at SERVER_IP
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

# Ask the domain's own nameservers, so this goes ahead within minutes of the
# DNS change instead of waiting out public resolvers' caches (TTL 1 hour).
# (The system resolver: this host can't reach public resolvers like 1.1.1.1.)
nameservers="$(dig +short NS "$DOMAIN" 2>/dev/null | sed 's/\.$//' || true)"
[ -n "$nameservers" ] || { echo "Waiting for DNS: no nameservers found for $DOMAIN"; exit 0; }
for ns in $nameservers; do
  for name in "$DOMAIN" "www.$DOMAIN"; do
    got="$(dig +short A "$name" @"$ns" 2>/dev/null | tail -n1 || true)"
    if [ "$got" != "$SERVER_IP" ]; then
      echo "Waiting for DNS: $name -> ${got:-none} at $ns (want $SERVER_IP)"; exit 0
    fi
  done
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
