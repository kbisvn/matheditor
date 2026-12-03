#!/usr/bin/env bash
# KBIS Math Editor - install the plugin for ONLYOFFICE Desktop Editors (Linux, current user).
#   ./install.sh            install / update
#   ./install.sh --remove   uninstall
set -euo pipefail

GUID='{83E69491-3D21-58BB-B632-FA11A47C83A2}'
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC="$HERE/kbis-math-editor"
DATA="${XDG_DATA_HOME:-$HOME/.local/share}/onlyoffice/desktopeditors"
PLUG="$DATA/data/sdkjs-plugins"          # user plugin folder of Desktop Editors 7.x-10.x
DEST="$PLUG/$GUID"

# where the ONLYOFFICE plugin SDK (sdkjs-plugins/v1) lives
find_sdk() {
  for d in /opt/onlyoffice/desktopeditors/editors/sdkjs-plugins \
           /usr/share/onlyoffice/desktopeditors/editors/sdkjs-plugins \
           /var/lib/flatpak/app/org.onlyoffice.desktopeditors/current/active/files/bin/editors/sdkjs-plugins \
           "$HOME/.local/share/flatpak/app/org.onlyoffice.desktopeditors/current/active/files/bin/editors/sdkjs-plugins" \
           /snap/onlyoffice-desktopeditors/current/opt/onlyoffice/desktopeditors/editors/sdkjs-plugins; do
    if [ -f "$d/v1/plugins.js" ]; then echo "$d"; return 0; fi
  done
  return 1
}

if [ "${1:-}" = "--remove" ]; then
  rm -rf "$DEST" "$DATA/sdkjs-plugins/$GUID"
  echo "Đã gỡ KBIS Math Editor khỏi $PLUG"
  exit 0
fi

[ -f "$SRC/config.json" ] || { echo "Không thấy thư mục plugin: $SRC" >&2; exit 1; }
if pgrep -x DesktopEditors >/dev/null 2>&1; then
  echo "Lưu ý: hãy đóng ONLYOFFICE rồi mở lại sau khi cài để plugin được nạp."
fi

mkdir -p "$PLUG"
rm -rf "$DEST"
cp -r "$SRC" "$DEST"

# The plugin loads ../v1/plugins.js (the SDK shipped with ONLYOFFICE, used offline).
# Desktop Editors copies it into the user plugin folder on start; link it if it is not there yet.
if [ ! -e "$PLUG/v1/plugins.js" ]; then
  if SDK="$(find_sdk)"; then
    ln -sfn "$SDK/v1" "$PLUG/v1"
    echo "Liên kết SDK plugin: $SDK/v1"
  else
    echo "Cảnh báo: không tìm thấy sdkjs-plugins/v1 của ONLYOFFICE; plugin có thể không chạy." >&2
  fi
fi

echo "Đã cài KBIS Math Editor vào: $DEST"
echo "Mở ONLYOFFICE > tab Plugin (Bổ trợ) > KBIS Math Editor."
