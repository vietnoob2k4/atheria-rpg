@echo off
setlocal
cd /d "%~dp0aetheria"
if errorlevel 1 exit /b 1
where node >nul 2>&1
if errorlevel 1 (
    echo Can Node.js 22.9 tro len.
    pause
    exit /b 1
)
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a<22?1:a===22?Number(b<9):0)"
if errorlevel 1 (
    echo Can Node.js 22.9 tro len.
    pause
    exit /b 1
)
if not exist node_modules\pg\package.json goto install
if not exist node_modules\ws\package.json goto install
goto launch
:install
call npm ci --ignore-scripts --no-audit --no-fund
if errorlevel 1 exit /b 1
:launch
echo Dang mo phong LAN. Cac may khac mo dia chi LAN duoc in ben duoi.
node --env-file-if-exists=.env --input-type=module -e "process.env.NODE_ENV='development';process.env.REQUIRE_DATABASE='true';process.env.COOKIE_SECURE='false';process.env.PUBLIC_ORIGIN='';process.env.DEV_CHEATS='false';const {resolve}=await import('node:path');process.argv[1]=resolve('server.mjs');await import('./server.mjs');"
set "game_exit=%errorlevel%"
if not "%game_exit%"=="0" pause
exit /b %game_exit%
