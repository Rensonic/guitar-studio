#!/usr/bin/env bash
set -euo pipefail

SRC="/Users/renzoalvarez/Library/Mobile Documents/com~apple~CloudDocs/Gemini Drive/Guitar App/app_index_v2.json"
DST="$(cd "$(dirname "$0")/.." && pwd)/src/data/app_index_v2.json"

cp "$SRC" "$DST"
echo "Synced app_index_v2.json -> $DST"
