#!/bin/sh
# Copy the shared kit into each app site's lib/ folder (each subdomain serves only its own folder).
cd "$(dirname "$0")/.."
for s in drape momentum vitrine shoebox folio; do
  [ -d "$s" ] || continue
  mkdir -p "$s/lib"
  cp apps-kit/*.css apps-kit/*.js "$s/lib/"
done
# Shoebox and Folio read text from images on the device
for s in shoebox folio; do
  [ -d "$s" ] || continue
  rm -rf "$s/lib/ocr" && cp -r apps-kit/ocr "$s/lib/ocr"
done
