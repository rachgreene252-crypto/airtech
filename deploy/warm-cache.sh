#!/usr/bin/env bash
# After a deploy, visit every page once and request every optimised image
# variant the pages reference, so the first real visitor gets cached,
# already-compressed images instead of waiting for them to be encoded.
# One at a time: AVIF encoding is heavy, and one of the 2 cores stays free
# for visitors while this runs (about 8 minutes after a deploy).
set -uo pipefail
BASE="${1:-http://127.0.0.1:3000}"
UA="airtech-cache-warmer"

pages="$(curl -s -A "$UA" "$BASE/sitemap.xml" | grep -o '<loc>[^<]*</loc>' | sed -E 's#</?loc>##g; s#^https?://[^/]+##')"
[ -n "$pages" ] || pages="/"
echo "$(echo "$pages" | wc -l) pages"

images="$(for p in $pages; do curl -s -A "$UA" "$BASE$p"; done \
  | grep -oE '/_next/image\?url=[^" ,]+' | sed 's/&amp;/\&/g' | sort -u)"
echo "$(echo "$images" | grep -c . ) image variants"

# Modern browsers ask for AVIF; that is the variant worth having warm.
echo "$images" | grep . | xargs -P 1 -I{} curl -s -o /dev/null -A "$UA" -H 'Accept: image/avif,image/webp,*/*' "$BASE{}"
echo "Cache warm."
