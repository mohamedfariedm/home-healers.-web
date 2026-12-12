#!/usr/bin/env bash
# Copies every /assets/... file referenced by src/ from the legacy public/ folder (read-only source).
SRC="${1:-D:/homeHellars Website/public}"
grep -rhoE '/assets/[A-Za-z0-9_ ./%()-]+\.(svg|png|jpe?g|webp|avif|gif|ico|mp4|webm)' src | sort -u | while read -r p; do
  d="$(printf '%b' "${p//%/\\x}")"
  [ -f "$SRC$p" ] && src="$SRC$p" || src="$SRC$d"
  if [ -f "$src" ]; then mkdir -p "public$(dirname "$p")"; [ -f "public$p" ] || cp "$src" "public$p"; else echo "MISSING $p"; fi
done
