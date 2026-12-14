#!/usr/bin/env bash
# Puts Beyond™ TV on a Google TV or Android TV from a Mac or Linux computer on the same Wi-Fi:
#
#   curl -fsSL https://raw.githubusercontent.com/YeahBuddyNZ/Beyond.TV/main/install.sh | bash
#
# It fetches Google's adb if it isn't already here (into ~/.beyondtv, nothing installed system wide), finds the TV,
# installs the newest Beyond™ TV and opens it. It changes nothing else: switching the home screen is done on the TV,
# by the person holding the remote. Give the TV's IP to skip the search: `bash install.sh 192.168.1.50`.
set -euo pipefail

# Piped into bash, the script arrives on stdin as it runs, so anything that read stdin would swallow the rest of it
# and bash would stop with no word. All of it is one function, read whole before anything runs, and adb is always
# handed /dev/null.
main() {

APK_URL="${BEYONDTV_APK_URL:-https://github.com/YeahBuddyNZ/Beyond.TV/releases/download/tv/BeyondTV.apk}"
PKG="nz.gobeyond.tv"
HOME_DIR="${BEYONDTV_HOME:-$HOME/.beyondtv}"

if [ -t 1 ]; then B=$'\033[1m'; G=$'\033[38;5;30m'; Y=$'\033[38;5;179m'; R=$'\033[38;5;167m'; D=$'\033[2m'; N=$'\033[0m'
else B= G= Y= R= D= N=; fi
say()  { printf '%s\n' "$*"; }
step() { printf '\n%s%s%s\n' "$G$B" "$*" "$N"; }
tv()   { printf '  %s📺 On the TV:%s %s\n' "$Y$B" "$N" "$*"; }
oops() { printf '\n%s%s%s\n' "$R$B" "$*" "$N" >&2; exit 1; }
# Piped into bash, stdin is this script, so questions are read from the terminal.
# Keys pressed while it was waiting would answer the next question, so they're thrown away first.
ask()  { local a; while IFS= read -r -t 0.1 a </dev/tty 2>/dev/null; do :; done
         printf '%s ' "$1" >/dev/tty; IFS= read -r a </dev/tty || a=; printf '%s' "$a"; }

say ""
say "${B}  ● ●   Beyond™ TV${N}"
say "${B}  ● ●   ${N}${D}Free your world.${N}"
say ""
say "This puts Beyond™ TV on your Google TV or Android TV (Android 8 or newer)."
say "It takes about five minutes and changes nothing else on the TV."
say ""
say "Before you start, on the TV:"
say "  1. Settings → System → About (on some TVs: Device Preferences → About)."
say "     Press ${B}Build${N} seven times, until it says you're a developer."
say "  2. Settings → System → Developer options → turn on ${B}USB debugging${N}."
say "  3. Settings → Network & Internet → your Wi-Fi shows the TV's ${B}IP address${N}."
say ""
ask "Press Enter when that's done."; say ""

# MARK: adb

step "1. Getting the tools"
ADB=""
if command -v adb >/dev/null 2>&1; then
  ADB="$(command -v adb)"
elif [ -x "$HOME_DIR/platform-tools/adb" ]; then
  ADB="$HOME_DIR/platform-tools/adb"
else
  case "$(uname -s)" in
    Darwin) os=darwin ;;
    Linux)  os=linux ;;
    *) oops "This script is for Mac and Linux. On Windows, use install.ps1 (see the README)." ;;
  esac
  say "Downloading Google's Android tools (about 7 MB) into $HOME_DIR"
  mkdir -p "$HOME_DIR"
  zip="$HOME_DIR/platform-tools.zip"
  curl -fL# -o "$zip" "https://dl.google.com/android/repository/platform-tools-latest-$os.zip"
  if command -v unzip >/dev/null 2>&1; then unzip -qo "$zip" -d "$HOME_DIR"
  elif command -v python3 >/dev/null 2>&1; then python3 -m zipfile -e "$zip" "$HOME_DIR" && chmod +x "$HOME_DIR/platform-tools/adb"
  else oops "Couldn't unpack the tools: install unzip and run this again."; fi
  rm -f "$zip"
  ADB="$HOME_DIR/platform-tools/adb"
fi
say "Using $ADB"

# MARK: Finding the TV

# Every address on this computer's network with port 5555 open: Android TVs listen there while debugging is on.
find_tvs() {
  local me base out i
  me="$( (ipconfig getifaddr en0 || ipconfig getifaddr en1) 2>/dev/null || true)"
  [ -n "$me" ] || me="$(ip -4 route get 1.1.1.1 2>/dev/null | sed -n 's/.* src \([0-9.]*\).*/\1/p' | head -1)"
  [ -n "$me" ] || me="$(hostname -I 2>/dev/null | awk '{print $1}')"
  case "$me" in *.*.*.*) ;; *) return 0 ;; esac
  base="${me%.*}"
  out="$(mktemp)"
  for i in $(seq 1 254); do
    [ "$base.$i" = "$me" ] && continue
    # Every job lets go of stdout: an address that never answers holds its connect for over a minute on a Mac,
    # and one still holding the $(...) pipe would keep the search waiting for it.
    ( ( exec 3<>"/dev/tcp/$base.$i/5555" ) 2>/dev/null && echo "$base.$i" >>"$out" ) >/dev/null 2>&1 </dev/null &
    ( sleep 2; kill $! 2>/dev/null ) >/dev/null 2>&1 </dev/null &
  done 2>/dev/null
  sleep 3
  sort -t. -k4 -n "$out"; rm -f "$out"
}

step "2. Finding your TV"
IP="${1:-}"
if [ -z "$IP" ]; then
  say "Looking on your Wi-Fi…"
  found="$(find_tvs || true)"
  count="$(printf '%s' "$found" | grep -c . || true)"
  if [ "$count" = "1" ]; then
    a="$(ask "Found one at ${B}$found${N}. Is that your TV? [Y/n]")"
    case "$a" in n*|N*) ;; *) IP="$found" ;; esac
  elif [ "$count" -gt 1 ]; then
    say "These could be your TV:"; printf '%s\n' "$found" | sed 's/^/  /'
  else
    say "${D}No TV answered with debugging on. Type its address anyway: the next step says what's wrong.${N}"
  fi
  while [ -z "$IP" ]; do IP="$(ask "Type the TV's IP address (like 192.168.1.50):")"; done
fi
# Newer TVs debug over Wi-Fi on a port of their own (Wireless debugging), so an address may come with one.
case "$IP" in *:*) T="$IP"; IP="${IP%:*}" ;; *) T="$IP:5555" ;; esac

say "Connecting to $T"
# On a Mac, Local Network privacy blocks an adb server that adb starts in the background ("No route to host"),
# so it's started from here instead, under the terminal's permission.
if [ "$(uname -s)" = Darwin ]; then
  adb_ kill-server >/dev/null 2>&1 || true
  ( "$ADB" nodaemon server >/dev/null 2>&1 </dev/null & )
  sleep 1
else
  adb_ start-server >/dev/null 2>&1 || true
fi
# Android 11 and newer can debug over Wi-Fi with a pairing code instead of port 5555 (Wireless debugging).
pair_wireless() {
  local p c n
  tv "Settings → System → Developer options → turn on ${B}Wireless debugging${N}, open it, then ${B}Pair device with pairing code${N}."
  p="$(ask "Type the IP address & port shown with the code (like $IP:37123), or press Enter to skip:")"
  [ -n "$p" ] || return 0
  c="$(ask "Type the six-digit code:")"
  if adb_ pair "$p" "$c" 2>&1 | grep -qi "success"; then
    say "Paired."
    # The TV announces the port it debugs on over mDNS; asking for it saves a mistyped or stale port.
    sleep 2
    n="$(adb_ mdns services 2>/dev/null | awk -v ip="$IP" '/_adb-tls-connect/ { for (i = 1; i <= NF; i++) if (index($i, ip ":") == 1) print $i }' | head -1)"
    if [ -n "$n" ]; then
      T="$n"; say "The TV is on $T."
    else
      tv "the Wireless debugging screen shows ${B}IP address & port${N}: not the pairing box, its port is different."
      n="$(ask "Type that IP address & port (like $IP:41234):")"
      while [ "$n" = "$p" ]; do n="$(ask "That's the pairing port. Type the one on the Wireless debugging screen itself:")"; done
      case "$n" in *:*) T="$n" ;; esac
    fi
  else
    say "That didn't pair. The code changes each time: open the pairing box again and we'll try once more."
    asked=no
  fi
}

# Says once what's in the way, in words, each time that changes; adb's own messages tell the cases apart.
explain() {
  case "$1" in
    unauthorized)
      tv "a box asks ${B}Allow USB debugging?${N} Tick ${B}Always allow from this computer${N}, then OK."
      say "  ${D}(No box? Press a button on the remote: it can hide behind the screensaver. Still nothing:"
      say "  Developer options → Revoke USB debugging authorisations. The box comes up again by itself.)${N}" ;;
    refused)
      if [ "${T##*:}" = 5555 ]; then
        say "  The TV is there, but its debugging door is shut."
        tv "Settings → System → Developer options → switch ${B}USB debugging${N} off, then on again."
      else
        say "  The TV hasn't let this computer in yet: it needs pairing first."
      fi ;;
    noroute)
      say "  This computer isn't allowed to reach the TV."
      if [ "$(uname -s)" = Darwin ]; then
        say "  On a Mac: System Settings → Privacy & Security → Local Network → turn on your terminal app, then run this again."
      fi ;;
    timeout)
      say "  Nothing answers at $IP. Check the address on the TV (Settings → Network & Internet) and that"
      say "  this computer is on the same network as the TV." ;;
    offline)
      say "  The TV answered but went quiet. Waiting for it…" ;;
    *)
      say "  ${D}Still trying to reach the TV…${N}" ;;
  esac
}

state=""
last=""
refused=0
asked=no
for _ in $(seq 1 90); do
  out="$(adb_ connect "$T" 2>&1 || true)"
  state="$(adb_ -s "$T" get-state 2>&1 || true)"
  [ "$state" = "device" ] && break
  case "$out $state" in
    *nauthori*) why=unauthorized ;;
    *efused*) why=refused ;;
    *"No route"*|*"not permitted"*) why=noroute ;;
    *"timed out"*|*imeout*|*"unreachable"*) why=timeout ;;
    *offline*) why=offline ;;
    *) why=other ;;
  esac
  # A TV on Wireless debugging announces its port over mDNS (it changes when switched off and on), so use that.
  if [ "$why" = refused ]; then
    n="$(adb_ mdns services 2>/dev/null | awk -v ip="$IP" '/_adb-tls-connect/ { for (i = 1; i <= NF; i++) if (index($i, ip ":") == 1) print $i }' | head -1)"
    if [ -n "$n" ] && [ "$n" != "$T" ]; then T="$n"; say "  The TV moved to $T. Trying that."; last=""; refused=0; continue; fi
  fi
  [ "$why" = "$last" ] || { explain "$why"; last="$why"; }
  if [ "$why" = refused ]; then refused=$((refused + 1)); else refused=0; fi
  # Shut for 20 seconds after switching debugging off and on: likely a TV that only debugs over Wi-Fi.
  # A Wireless debugging port that says no isn't paired yet, so ask straight away.
  if { [ "$refused" -ge 10 ] || { [ "$refused" -ge 1 ] && [ "${T##*:}" != 5555 ]; }; } && [ "$asked" = no ]; then
    asked=yes
    [ "${T##*:}" = 5555 ] && say "  Newer TVs open a different door. Let's try that."
    pair_wireless
    last=""; refused=0
  fi
  sleep 2
done
if [ "$state" != "device" ]; then
  adb_ disconnect "$T" >/dev/null 2>&1 || true
  oops "Couldn't reach the TV at $IP. Check the address, that USB debugging is on, and that both are on the same Wi-Fi, then run this again."
fi

# Beyond™ TV switches the home screen through the TV's own ADB on 127.0.0.1:5555. A TV reached over Wireless
# debugging keeps 5555 shut, so it's opened here (until the TV restarts) and the rest goes through it.
if [ "${T##*:}" != 5555 ]; then
  adb_ -s "$T" tcpip 5555 >/dev/null 2>&1 || true
  sleep 3
  for _ in $(seq 1 10); do
    adb_ connect "$IP:5555" >/dev/null 2>&1 || true
    [ "$(adb_ -s "$IP:5555" get-state 2>/dev/null || true)" = device ] && { T="$IP:5555"; break; }
    sleep 2
  done
fi

prop() { adb_ -s "$T" shell getprop "$1" 2>/dev/null | tr -d '\r'; }
brand="$(prop ro.product.brand)"; model="$(prop ro.product.model)"; sdk="$(prop ro.build.version.sdk)"
say "Found ${B}$brand $model${N} (Android $(prop ro.build.version.release))"
if [ -n "$sdk" ] && [ "$sdk" -lt 26 ]; then
  oops "This TV runs Android older than 8, which Beyond™ TV can't run on. A Google TV streamer on HDMI can."
fi

# MARK: Installing

step "3. Installing Beyond™ TV"
apk="$(mktemp -d)/BeyondTV.apk"
curl -fL# -o "$apk" "$APK_URL" || oops "Couldn't download Beyond™ TV. Check the internet connection and try again."
result="$(adb_ -s "$T" install -r "$apk" 2>&1 || true)"
if ! printf '%s' "$result" | grep -q Success; then
  if printf '%s' "$result" | grep -q "UPDATE_INCOMPATIBLE\|signatures do not match"; then
    say "There's an older Beyond™ TV on this TV, signed differently, so it has to come off first."
    tv "if Beyond™ TV is your home screen now, open ${B}Beyond™ TV → Home Screen → Original${N} first."
    a="$(ask "Remove the old copy and install the new one? [y/N]")"
    case "$a" in y*|Y*) ;; *) oops "Nothing changed. Run this again when you're ready." ;; esac
    adb_ -s "$T" uninstall "$PKG" >/dev/null 2>&1 || true
    result="$(adb_ -s "$T" install "$apk" 2>&1 || true)"
  fi
fi
printf '%s' "$result" | grep -q Success || oops "The TV didn't take it: $(printf '%s' "$result" | tail -1)"
rm -f "$apk"
say "Installed."

# TCL blocks background jobs unless allowed, and the switch is one. Other TVs don't need it.
case "$(printf '%s' "$brand" | tr '[:upper:]' '[:lower:]')" in
  *tcl*) adb_ -s "$T" shell "appops set $PKG AUTO_START allow || appops set $PKG APP_AUTO_START allow" >/dev/null 2>&1 || true ;;
esac

# The kids' lock and the settings lock see which app is in front: allowed now, from this computer, since some TVs
# (newer Sonys) shut the TV's own debugging again after a restart and the app can't allow it itself (ADR 0109).
adb_ -s "$T" shell "appops set $PKG GET_USAGE_STATS allow; appops set $PKG SYSTEM_ALERT_WINDOW allow" >/dev/null 2>&1 || true

adb_ -s "$T" shell am start -n "$PKG/.SettingsActivity" >/dev/null 2>&1 || true
adb_ disconnect "$T" >/dev/null 2>&1 || true

# MARK: Over to the TV

step "4. Over to you"
say "Beyond™ TV is open on the TV. To make it your home screen:"
tv "${B}Home Screen → Beyond™ TV${N}. The TV asks to allow debugging once more: tick ${B}Always allow${N}, then OK."
say ""
say "What that does: your home screen and screensaver change, and a short list of the TV's promo apps"
say "is switched off (never uninstalled). ${B}Home Screen → Original${N} brings it all back, any time."
say ""
say "Your city, the shelf and the profiles are in Beyond™ TV's settings on the TV."
say "From now on it keeps itself up to date: when there's a new version, the TV asks, and one OK installs it."
say ""
say "${G}${B}Enjoy. Free your world.${N}"
}

adb_() { "$ADB" "$@" </dev/null; }

main "$@"
