#!/bin/zsh
cd -- "$(dirname "$0")/.." || exit 1
node scripts/build-engine.js || exit 1
node demo/image-demo.mjs
echo '按回车关闭'
read
