#!/bin/zsh
cd -- "$(dirname "$0")/.." || exit 1
node scripts/build-engine.js || exit 1
node demo/server.mjs --open
