#!/usr/bin/env bash
set -euo pipefail
export PATH="$HOME/.cargo/bin:$PATH"
cd "$(dirname "$0")/.."
mkdir -p src-tauri/binaries
swiftc -O src-tauri/swift-audio-host/main.swift -o src-tauri/binaries/guitar-studio-host-aarch64-apple-darwin
cp src-tauri/binaries/guitar-studio-host-aarch64-apple-darwin src-tauri/binaries/guitar-studio-host
npm run tauri build -- --bundles app
rm -rf "/Applications/Guitar Studio.app"
ditto "src-tauri/target/release/bundle/macos/Guitar Studio.app" "/Applications/Guitar Studio.app"
touch "/Applications/Guitar Studio.app"
echo "Installed /Applications/Guitar Studio.app"
