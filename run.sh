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

PORT_NUM="$(node --env-file-if-exists=.env -e "console.log(Number(process.env.PORT)||4173)")"

find_port_pids() {
    if command -v lsof >/dev/null 2>&1; then
        lsof -tiTCP:"$PORT_NUM" -sTCP:LISTEN 2>/dev/null || true
    elif command -v ss >/dev/null 2>&1; then
        ss -ltnp "sport = :$PORT_NUM" 2>/dev/null | sed -n 's/.*pid=\([0-9][0-9]*\).*/\1/p' | sort -u
    elif command -v fuser >/dev/null 2>&1; then
        fuser "$PORT_NUM"/tcp 2>/dev/null | tr ' ' '\n' | grep -E '^[0-9]+$' || true
    fi
}

PIDS="$(find_port_pids)"
if [ -n "$PIDS" ]; then
    echo "Cong $PORT_NUM dang bi chiem. Dang tat tien trinh cu..."
    for pid in $PIDS; do
        [ "$pid" = "$$" ] || kill -TERM "$pid" 2>/dev/null || true
    done
    i=0
    while [ "$i" -lt 20 ]; do
        [ -z "$(find_port_pids)" ] && break
        sleep 0.1
        i=$((i + 1))
    done
    REMAINING="$(find_port_pids)"
    if [ -n "$REMAINING" ]; then
        for pid in $REMAINING; do
            [ "$pid" = "$$" ] || kill -KILL "$pid" 2>/dev/null || true
        done
        sleep 0.2
    fi
fi

echo "Dang khoi dong Aetheria. Nhan Ctrl+C de dung."
exec node --env-file-if-exists=.env server.mjs
