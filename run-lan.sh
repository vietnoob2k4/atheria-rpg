#!/bin/sh
set -eu
cd -- "$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)/aetheria"
if ! command -v node >/dev/null 2>&1 || ! node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22 || (a===22 && b>=9)?0:1)'; then
    echo "Can Node.js 22.9 tro len." >&2
    exit 1
fi
if [ ! -d node_modules/pg ] || [ ! -d node_modules/ws ]; then
    npm ci --ignore-scripts --no-audit --no-fund
fi
# Load .env first, then explicitly select LAN settings. Never print DB credentials.
echo "Dang mo phong LAN. Cac may khac mo dia chi LAN duoc in ben duoi."
exec node --env-file-if-exists=.env --input-type=module -e 'process.env.NODE_ENV="development"; process.env.REQUIRE_DATABASE="true"; process.env.COOKIE_SECURE="false"; process.env.PUBLIC_ORIGIN=""; process.env.DEV_CHEATS="false"; const {resolve}=await import("node:path"); process.argv[1]=resolve("server.mjs"); await import("./server.mjs");'
