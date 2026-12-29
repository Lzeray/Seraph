#!/usr/bin/env bash
# Run as your desktop user. The touchpad setting applies to all GNOME apps
# until you press Enter here or interrupt the launcher.
set -eu

schema=org.gnome.desktop.peripherals.touchpad
key=disable-while-typing
url='https://lzeray.github.io/Seraph/?controls=wasd'

if ! [[ -t 0 ]]; then
  echo 'Run bash Seraph-GNOME.sh from a terminal in your GNOME session.' >&2
  exit 1
fi

previous=$(gsettings get "$schema" "$key")
if [[ "$previous" == true ]]; then
  restore() {
    if gsettings set "$schema" "$key" true && [[ $(gsettings get "$schema" "$key") == true ]]; then
      echo 'Restored Disable While Typing.'
    else
      echo "Restore manually with  gsettings set $schema $key true" >&2
    fi
  }
  trap restore EXIT
  trap 'exit 130' INT
  trap 'exit 143' TERM
  trap 'exit 129' HUP
  echo 'Allowing keyboard and touchpad together in all GNOME apps until you press Enter.'
  gsettings set "$schema" "$key" false
  if [[ $(gsettings get "$schema" "$key") != false ]]; then
    echo 'GNOME did not apply the touchpad setting.' >&2
    exit 1
  fi
elif [[ "$previous" == false ]]; then
  echo 'Disable While Typing is already off. No setting changed.'
else
  echo 'Unexpected touchpad setting. No setting changed.' >&2
  exit 1
fi

echo 'Seraph · Hold W, A, S or D and move one finger on the touchpad.'
xdg-open "$url" || echo "Open this link in your browser  $url"
echo 'Keep this terminal open while playing. Press Enter here when finished.'
read -r _ || true
