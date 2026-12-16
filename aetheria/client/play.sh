#!/bin/sh
set -eu
client_dir="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
if command -v xdg-open >/dev/null 2>&1; then
    exec xdg-open "$client_dir/index.html"
elif command -v gio >/dev/null 2>&1; then
    exec gio open "$client_dir/index.html"
fi
echo "Mo file nay bang trinh duyet: $client_dir/index.html"
