#!/bin/sh
set -eu

# Resolve the project directory even when launched from another directory.
cd -- "$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)/aetheria"

if ! command -v node >/dev/null 2>&1; then
    echo "Can cai Node.js 22 tro len de chay game." >&2
    exit 1
fi
if ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 22 ? 0 : 1)'; then
    echo "Can Node.js 22 tro len. Phien ban hien tai: $(node --version)" >&2
    exit 1
fi

echo "Dang khoi dong Aetheria. Nhan Ctrl+C de dung."
exec node server.mjs
