#!/bin/bash
# Gộp cảnh 3D (src3d/) cùng three.js thành một tệp scene3d.js chạy thẳng bằng thẻ script thường.
# Cần Node; lần đầu chạy sẽ tải three và esbuild về thư mục .g3 (không đưa lên git).
set -eo pipefail
cd "$(dirname "$0")/.."
G=${G3_DIR:-.g3}
if [ ! -d "$G/node_modules/three" ]; then mkdir -p "$G" && (cd "$G" && npm init -y >/dev/null && npm install three@0.187.0 esbuild >/dev/null); fi
NODE_PATH="$G/node_modules" "$G/node_modules/.bin/esbuild" src3d/main.js --bundle --minify --format=iife --target=es2019 --legal-comments=eof --outfile=scene3d.js "$@"
ls -la scene3d.js | awk '{print "scene3d.js: " $5 " byte"}'
