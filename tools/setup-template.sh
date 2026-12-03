#!/usr/bin/env bash
# =====================================================================
#  KBIS Math Editor @VERSION@ - bộ cài cho ONLYOFFICE Desktop Editors (Linux)
#  Một tệp duy nhất: chứa sẵn plugin, tự tìm ONLYOFFICE đã cài (.deb / Flatpak / Snap).
#
#  Cách dùng:
#    bash kbis-math-editor-setup.sh                 cài cho tài khoản đang dùng (không cần sudo)
#    sudo bash kbis-math-editor-setup.sh --system   cài cho MỌI tài khoản trên máy (phòng máy),
#                                                   tự cài lại sau mỗi lần cập nhật ONLYOFFICE
#    bash kbis-math-editor-setup.sh --check         kiểm tra ONLYOFFICE và trạng thái plugin
#    bash kbis-math-editor-setup.sh --remove        gỡ (thêm sudo và --system để gỡ bản toàn máy)
#  Tuỳ chọn thêm:  --no-restart  (không đóng/mở lại ONLYOFFICE)   --yes  (không hỏi)
# =====================================================================
set -euo pipefail

VERSION='@VERSION@'
GUID='{83E69491-3D21-58BB-B632-FA11A47C83A2}'
NAME='KBIS Math Editor'
SHARE=/usr/local/share/kbis-math-editor          # bản lưu dùng cho chế độ --system
HOOK=/etc/apt/apt.conf.d/99kbis-math-editor

MODE=user; ACTION=install; RESTART=1; YES=0
for a in "$@"; do
  case "$a" in
    --system|--all-users) MODE=system ;;
    --user) MODE=user ;;
    --remove|--uninstall) ACTION=remove ;;
    --check|--status) ACTION=check ;;
    --no-restart) RESTART=0 ;;
    --yes|-y) YES=1 ;;
    --reinstall-from-hook) ACTION=hook; MODE=system; RESTART=0; YES=1 ;;
    -h|--help) sed -n '2,16p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "Tuỳ chọn không hợp lệ: $a (xem --help)" >&2; exit 2 ;;
  esac
done

if [ -t 1 ]; then G=$'\e[32m'; Y=$'\e[33m'; R=$'\e[31m'; B=$'\e[1m'; N=$'\e[0m'; else G=; Y=; R=; B=; N=; fi
ok()   { echo "${G}✔${N} $*"; }
warn() { echo "${Y}!${N} $*"; }
die()  { echo "${R}✘ $*${N}" >&2; exit 1; }
step() { echo; echo "${B}▶ $*${N}"; }

# ------------------------------------------------------------------ the real (non-root) user
if [ "$(id -u)" -eq 0 ] && [ -n "${SUDO_USER:-}" ] && [ "$SUDO_USER" != root ]; then
  TUSER="$SUDO_USER"; THOME="$(getent passwd "$SUDO_USER" | cut -d: -f6)"
else
  TUSER="$(id -un)"; THOME="$HOME"
fi
as_user() { if [ "$(id -un)" = "$TUSER" ]; then "$@"; else sudo -u "$TUSER" -H "$@"; fi; }

# ------------------------------------------------------------------ find ONLYOFFICE
DEB_DIR=''; FLATPAK=0; SNAP=0; OO_VER=''
detect_onlyoffice() {
  for d in /opt/onlyoffice/desktopeditors /usr/lib/onlyoffice/desktopeditors /usr/share/onlyoffice/desktopeditors; do
    if [ -d "$d/editors/sdkjs-plugins" ]; then DEB_DIR="$d"; break; fi
  done
  if command -v flatpak >/dev/null 2>&1 && flatpak info org.onlyoffice.desktopeditors >/dev/null 2>&1; then FLATPAK=1; fi
  if command -v snap >/dev/null 2>&1 && snap list onlyoffice-desktopeditors >/dev/null 2>&1; then SNAP=1; fi
  if command -v dpkg-query >/dev/null 2>&1; then
    OO_VER="$(dpkg-query -W -f='${Version}' onlyoffice-desktopeditors 2>/dev/null || true)"
  fi
  if [ -z "$OO_VER" ] && [ "$FLATPAK" = 1 ]; then OO_VER="$(flatpak info org.onlyoffice.desktopeditors 2>/dev/null | awk -F': *' '/Version/{print $2; exit}')"; fi
  if [ -z "$OO_VER" ] && [ "$SNAP" = 1 ]; then OO_VER="$(snap list onlyoffice-desktopeditors 2>/dev/null | awk 'NR==2{print $2}')"; fi
  if [ -z "$OO_VER" ] && [ -n "$DEB_DIR" ]; then
    OO_VER="$(grep -ao 'Version="[0-9.]*' "$DEB_DIR/editors/sdkjs/word/sdk-all-min.js" 2>/dev/null | head -1 | cut -d'"' -f2 || true)"
  fi
}
# user plugin folders for each kind of install
user_plugin_dirs() {
  local h="$1"
  [ -n "$DEB_DIR" ] && echo "$h/.local/share/onlyoffice/desktopeditors/data/sdkjs-plugins"
  [ "$FLATPAK" = 1 ] && echo "$h/.var/app/org.onlyoffice.desktopeditors/data/onlyoffice/desktopeditors/data/sdkjs-plugins"
  [ "$SNAP" = 1 ] && echo "$h/snap/onlyoffice-desktopeditors/current/.local/share/onlyoffice/desktopeditors/data/sdkjs-plugins"
  return 0
}
sdk_dir() { # sdkjs-plugins folder holding v1/plugins.js
  local c
  for c in "${DEB_DIR:+$DEB_DIR/editors/sdkjs-plugins}" \
           /var/lib/flatpak/app/org.onlyoffice.desktopeditors/current/active/files/bin/editors/sdkjs-plugins \
           "$THOME/.local/share/flatpak/app/org.onlyoffice.desktopeditors/current/active/files/bin/editors/sdkjs-plugins" \
           /snap/onlyoffice-desktopeditors/current/opt/onlyoffice/desktopeditors/editors/sdkjs-plugins; do
    [ -n "$c" ] && [ -f "$c/v1/plugins.js" ] && { echo "$c"; return 0; }
  done
  return 1
}
version_ok() { # >= 8.2
  local v="$1" maj min
  maj="${v%%.*}"; min="${v#*.}"; min="${min%%.*}"
  [[ "$maj" =~ ^[0-9]+$ ]] || return 0
  [[ "$min" =~ ^[0-9]+$ ]] || min=0
  [ "$maj" -gt 8 ] || { [ "$maj" -eq 8 ] && [ "$min" -ge 2 ]; }
}

# ------------------------------------------------------------------ payload (plugin folder, tar.gz, base64)
TMP=''
cleanup() { [ -n "$TMP" ] && rm -rf "$TMP"; return 0; }
trap cleanup EXIT
extract_payload() {
  TMP="$(mktemp -d)"
  local line
  line=$(awk '/^__KBIS_PAYLOAD_BELOW__$/{print NR + 1; exit 0}' "$0")
  [ -n "$line" ] || die "Tệp cài đặt bị hỏng (không thấy dữ liệu plugin)."
  tail -n +"$line" "$0" | base64 -d | tar -xz -C "$TMP" || die "Không giải nén được dữ liệu plugin (tệp tải về có thể bị lỗi)."
  [ -f "$TMP/kbis-math-editor/config.json" ] || die "Dữ liệu plugin không hợp lệ."
  PAYLOAD="$TMP/kbis-math-editor"
}

# ------------------------------------------------------------------ ONLYOFFICE process handling
RUNNING_DOC=0
oo_running() { pgrep -u "$TUSER" -f 'DesktopEditors|desktopeditors' >/dev/null 2>&1; }
close_onlyoffice() {
  [ "$RESTART" = 1 ] || return 0
  if oo_running; then
    RUNNING_DOC=1
    if [ "$YES" = 0 ] && [ -t 0 ]; then
      read -r -p "ONLYOFFICE đang mở. Hãy LƯU tài liệu, rồi bấm Enter để đóng ONLYOFFICE và tiếp tục (Ctrl+C để huỷ)... " _
    fi
    pkill -u "$TUSER" -f 'DesktopEditors' 2>/dev/null || true
    for _ in 1 2 3 4 5 6 7 8 9 10; do oo_running || break; sleep 1; done
    oo_running && warn "ONLYOFFICE chưa đóng hẳn; plugin sẽ có hiệu lực sau khi mở lại." || ok "Đã đóng ONLYOFFICE."
  fi
}
start_onlyoffice() {
  [ "$RESTART" = 1 ] && [ "$RUNNING_DOC" = 1 ] || return 0
  [ -n "${DISPLAY:-}${WAYLAND_DISPLAY:-}" ] || return 0
  local cmd=''
  if [ -n "$DEB_DIR" ] && command -v desktopeditors >/dev/null 2>&1; then cmd=desktopeditors
  elif [ "$FLATPAK" = 1 ]; then cmd='flatpak run org.onlyoffice.desktopeditors'
  elif [ "$SNAP" = 1 ]; then cmd=onlyoffice-desktopeditors; fi
  [ -n "$cmd" ] || return 0
  as_user env DISPLAY="${DISPLAY:-}" nohup $cmd >/dev/null 2>&1 &
  ok "Đã mở lại ONLYOFFICE."
}

# ------------------------------------------------------------------ install pieces
install_into() { # $1 = sdkjs-plugins folder, $2 = owner (user or root)
  local dir="$1" owner="$2" dest="$1/$GUID"
  if [ "$owner" = root ]; then
    mkdir -p "$dir"; rm -rf "$dest"; cp -r "$PAYLOAD" "$dest"; chmod -R a+rX "$dest"
  else
    as_user mkdir -p "$dir"; as_user rm -rf "$dest"
    cp -r "$PAYLOAD" "$dest"; chown -R "$TUSER": "$dest" 2>/dev/null || true
    # Desktop Editors copies the plugin SDK (v1) into this folder on first start; link it if missing
    if [ ! -e "$dir/v1/plugins.js" ]; then
      local sdk; if sdk="$(sdk_dir)"; then as_user ln -sfn "$sdk/v1" "$dir/v1"; fi
    fi
  fi
  ok "Đã cài vào $dest"
}
installed_version() { python3 -c "import json,sys;print(json.load(open(sys.argv[1]))['version'])" "$1/$GUID/config.json" 2>/dev/null || sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' "$1/$GUID/config.json" 2>/dev/null | head -1; }

install_system_hook() {
  mkdir -p "$SHARE"
  rm -rf "$SHARE/kbis-math-editor"; cp -r "$PAYLOAD" "$SHARE/kbis-math-editor"; chmod -R a+rX "$SHARE"
  cp "$0" "$SHARE/kbis-math-editor-setup.sh"; chmod 755 "$SHARE/kbis-math-editor-setup.sh"
  if [ -d /etc/apt/apt.conf.d ]; then
    cat > "$HOOK" <<EOF
// KBIS Math Editor: cài lại plugin vào ONLYOFFICE sau mỗi lần apt cập nhật gói
DPkg::Post-Invoke { "if [ -x $SHARE/kbis-math-editor-setup.sh ] && [ -d /opt/onlyoffice/desktopeditors/editors/sdkjs-plugins ] && [ ! -d '/opt/onlyoffice/desktopeditors/editors/sdkjs-plugins/$GUID' ]; then $SHARE/kbis-math-editor-setup.sh --reinstall-from-hook >/dev/null 2>&1 || true; fi"; };
EOF
    ok "Đã đặt móc apt: plugin tự cài lại khi ONLYOFFICE được cập nhật."
  fi
}

# ------------------------------------------------------------------ actions
do_check() {
  step "ONLYOFFICE"
  [ -n "$DEB_DIR" ] && ok "Bản .deb: $DEB_DIR"
  [ "$FLATPAK" = 1 ] && ok "Bản Flatpak: org.onlyoffice.desktopeditors"
  [ "$SNAP" = 1 ] && ok "Bản Snap: onlyoffice-desktopeditors"
  if [ -z "$DEB_DIR" ] && [ "$FLATPAK" = 0 ] && [ "$SNAP" = 0 ]; then warn "Không tìm thấy ONLYOFFICE Desktop Editors."; fi
  [ -n "$OO_VER" ] && echo "  Phiên bản: $OO_VER"
  step "$NAME"
  local found=0 d v
  if [ -n "$DEB_DIR" ] && [ -d "$DEB_DIR/editors/sdkjs-plugins/$GUID" ]; then
    v=$(installed_version "$DEB_DIR/editors/sdkjs-plugins"); ok "Toàn máy: $v ($DEB_DIR/editors/sdkjs-plugins/$GUID)"; found=1
  fi
  while read -r d; do
    [ -n "$d" ] && [ -d "$d/$GUID" ] && { v=$(installed_version "$d"); ok "Người dùng $TUSER: $v ($d/$GUID)"; found=1; }
  done < <(user_plugin_dirs "$THOME")
  [ -f "$HOOK" ] && ok "Móc apt tự cài lại: có"
  [ "$found" = 1 ] || warn "Chưa cài."
  echo "  Bộ cài này: $VERSION"
}

do_remove() {
  step "Gỡ $NAME"
  close_onlyoffice
  if [ "$MODE" = system ]; then
    [ "$(id -u)" -eq 0 ] || die "Gỡ bản toàn máy cần sudo: sudo bash $0 --remove --system"
    [ -n "$DEB_DIR" ] && rm -rf "$DEB_DIR/editors/sdkjs-plugins/$GUID"
    rm -rf "$SHARE" "$HOOK"
    for h in /home/*; do
      [ -d "$h/.local/share/onlyoffice" ] && rm -rf "$h/.local/share/onlyoffice/desktopeditors/data/sdkjs-plugins/$GUID"
    done
    ok "Đã gỡ bản toàn máy."
  fi
  while read -r d; do [ -n "$d" ] && rm -rf "$d/$GUID"; done < <(user_plugin_dirs "$THOME")
  rm -rf "$THOME/.local/share/onlyoffice/desktopeditors/sdkjs-plugins/$GUID"   # very old location
  ok "Đã gỡ khỏi tài khoản $TUSER."
  start_onlyoffice
}

do_install() {
  echo "${B}$NAME $VERSION${N} — trình soạn công thức kiểu MathType cho ONLYOFFICE"
  step "Kiểm tra ONLYOFFICE"
  if [ -z "$DEB_DIR" ] && [ "$FLATPAK" = 0 ] && [ "$SNAP" = 0 ]; then
    die "Chưa thấy ONLYOFFICE Desktop Editors trên máy. Cài ONLYOFFICE trước (ví dụ: tải gói .deb tại https://www.onlyoffice.com/download-desktop.aspx), rồi chạy lại script."
  fi
  [ -n "$DEB_DIR" ] && ok "ONLYOFFICE (.deb) tại $DEB_DIR"
  [ "$FLATPAK" = 1 ] && ok "ONLYOFFICE (Flatpak)"
  [ "$SNAP" = 1 ] && ok "ONLYOFFICE (Snap)"
  if [ -n "$OO_VER" ]; then
    if version_ok "$OO_VER"; then ok "Phiên bản $OO_VER"
    else die "ONLYOFFICE $OO_VER quá cũ: $NAME cần 8.2 trở lên (khuyến nghị 10.0). Hãy cập nhật ONLYOFFICE."; fi
  fi

  extract_payload
  close_onlyoffice

  if [ "$MODE" = system ]; then
    [ "$(id -u)" -eq 0 ] || die "Cài cho mọi tài khoản cần sudo: sudo bash $0 --system"
    step "Cài cho mọi tài khoản"
    if [ -n "$DEB_DIR" ]; then
      install_into "$DEB_DIR/editors/sdkjs-plugins" root
      install_system_hook
      # remove per-user copies so the system copy (and later updates) is used
      for h in /home/*; do rm -rf "$h/.local/share/onlyoffice/desktopeditors/data/sdkjs-plugins/$GUID" 2>/dev/null || true; done
    else
      warn "Bản Flatpak/Snap không cho cài vào thư mục chương trình; cài cho từng tài khoản trong /home."
      for h in /home/*; do
        [ -d "$h" ] || continue
        local u; u="$(stat -c %U "$h")"; id "$u" >/dev/null 2>&1 || continue
        TUSER="$u"; THOME="$h"
        while read -r d; do [ -n "$d" ] && install_into "$d" user; done < <(user_plugin_dirs "$h")
      done
    fi
  else
    step "Cài cho tài khoản $TUSER"
    while read -r d; do [ -n "$d" ] && install_into "$d" user; done < <(user_plugin_dirs "$THOME")
  fi

  [ "$ACTION" = hook ] && return 0
  start_onlyoffice
  echo
  ok "${B}Hoàn tất.${N} Mở ONLYOFFICE › tab ${B}Plugin${N} › ${B}KBIS Math Editor${N}."
  [ "$RUNNING_DOC" = 1 ] || echo "  (Nếu ONLYOFFICE đang mở ở tài khoản khác, hãy đóng rồi mở lại.)"
}

detect_onlyoffice
case "$ACTION" in
  check) do_check ;;
  remove) do_remove ;;
  install|hook) do_install ;;
esac
exit 0
__KBIS_PAYLOAD_BELOW__
