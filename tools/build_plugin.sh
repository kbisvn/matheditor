#!/usr/bin/env bash
# Build distributable packages of the KBIS Math Editor ONLYOFFICE plugin into dist/
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/onlyoffice-plugin"
OUT="$ROOT/dist"
VER=$(python3 -c "import json;print(json.load(open('$SRC/kbis-math-editor/config.json'))['version'])")
rm -rf "$OUT"; mkdir -p "$OUT"
# 1) .plugin = zip of the plugin folder contents (config.json at the root of the archive)
(cd "$SRC/kbis-math-editor" && zip -qr -X "$OUT/kbis-math-editor-$VER.plugin" . -x '*.DS_Store')
# 2) Linux bundle: install.sh + plugin folder + README
STAGE="$OUT/KBIS-Math-Editor-$VER"
mkdir -p "$STAGE"
cp -r "$SRC/kbis-math-editor" "$SRC/install.sh" "$SRC/README.md" "$STAGE/"
(cd "$OUT" && tar -czf "KBIS-Math-Editor-$VER-linux.tar.gz" "KBIS-Math-Editor-$VER" && rm -rf "KBIS-Math-Editor-$VER")
# 3) single-file installer with the plugin embedded
SETUP="$OUT/kbis-math-editor-$VER-setup.sh"
sed "s/@VERSION@/$VER/g" "$ROOT/tools/setup-template.sh" > "$SETUP"
tar -C "$SRC" -czf - kbis-math-editor | base64 -w 76 >> "$SETUP"
chmod 755 "$SETUP"
bash -n "$SETUP"
ls -la "$OUT"
