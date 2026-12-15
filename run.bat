@echo off
setlocal
cd /d "%~dp0aetheria"
if errorlevel 1 exit /b 1

where node >nul 2>&1
if errorlevel 1 (
    echo Can cai Node.js 22.9 tro len de chay game.
    pause
    exit /b 1
)
node -e "const [major, minor] = process.versions.node.split('.').map(Number); process.exit(major > 22 || (major === 22 && minor >= 9) ? 0 : 1)"
if errorlevel 1 (
    echo Can Node.js 22.9 tro len. Phien ban hien tai:
    node --version
    pause
    exit /b 1
)

if not exist node_modules\pg\package.json goto install_deps
if not exist node_modules\ws\package.json goto install_deps
goto start_game
:install_deps
echo Dang cai thu vien lan dau...
call npm ci --ignore-scripts --no-audit --no-fund
if errorlevel 1 (
    pause
    exit /b 1
)
:start_game
echo Dang khoi dong Aetheria. Nhan Ctrl+C de dung.
node --env-file-if-exists=.env server.mjs
set "server_exit=%errorlevel%"
if not "%server_exit%"=="0" pause
exit /b %server_exit%
