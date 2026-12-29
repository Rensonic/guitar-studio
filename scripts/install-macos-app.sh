#!/usr/bin/env bash
set -euo pipefail
export PATH="$HOME/.cargo/bin:$PATH"
cd "$(dirname "$0")/.."
npm run tauri build -- --bundles app
rm -rf "/Applications/Guitar Studio.app"
ditto "src-tauri/target/release/bundle/macos/Guitar Studio.app" "/Applications/Guitar Studio.app"
touch "/Applications/Guitar Studio.app"
echo "Installed /Applications/Guitar Studio.app"
