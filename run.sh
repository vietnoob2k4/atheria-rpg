#!/bin/sh
set -eu

# Resolve the project directory even when launched from another directory.
cd -- "$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)/aetheria"

if ! command -v node >/dev/null 2>&1; then
    echo "Can cai Node.js 22.9 tro len de chay game." >&2
    exit 1
fi
if ! node -e 'const [major, minor] = process.versions.node.split(".").map(Number); process.exit(major > 22 || (major === 22 && minor >= 9) ? 0 : 1)'; then
    echo "Can Node.js 22.9 tro len. Phien ban hien tai: $(node --version)" >&2
    exit 1
fi

if [ ! -d node_modules/pg ] || [ ! -d node_modules/ws ]; then
    echo "Dang cai thu vien lan dau..."
    npm ci --ignore-scripts --no-audit --no-fund
fi

echo "Dang khoi dong Aetheria. Nhan Ctrl+C de dung."
exec node --env-file-if-exists=.env server.mjs
