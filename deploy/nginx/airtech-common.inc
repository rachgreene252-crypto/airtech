# /etc/nginx/snippets/airtech-common.inc: shared by the HTTP and HTTPS sites.

client_max_body_size 6m;   # enquiry attachments are capped at 4MB in the app
server_tokens off;

# Let's Encrypt HTTP-01 challenges.
location ^~ /.well-known/acme-challenge/ {
    root /var/www/certbot;
    default_type text/plain;
}

# Hashed build assets: served from disk, cached forever.
location ^~ /_next/static/ {
    alias /srv/airtech/current/.next/static/;
    add_header Cache-Control "public, max-age=31536000, immutable";
    access_log off;
}

# Original photographs and the hero video, straight from disk (nginx handles
# byte-range requests for the video). Optimised variants go through
# /_next/image below.
location ~ ^/(images|videos)/ {
    root /srv/airtech/current/public;
    add_header Cache-Control "public, max-age=604800";
    access_log off;
    try_files $uri =404;
}

location / {
    limit_req zone=airtech_post burst=5 nodelay;
    proxy_pass http://airtech_app;
    proxy_http_version 1.1;
    proxy_set_header Connection "";
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-Host $host;
    proxy_read_timeout 60s;
    proxy_send_timeout 60s;
}
