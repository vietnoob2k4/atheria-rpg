@echo off
setlocal
cd /d "%~dp0aetheria"
if errorlevel 1 exit /b 1

where node >nul 2>&1
if errorlevel 1 (
    echo Can cai Node.js 22 tro len de chay game.
    pause
    exit /b 1
)
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)"
if errorlevel 1 (
    echo Can Node.js 22 tro len. Phien ban hien tai:
    node --version
    pause
    exit /b 1
)

echo Dang khoi dong Aetheria. Nhan Ctrl+C de dung.
node server.mjs
set "server_exit=%errorlevel%"
if not "%server_exit%"=="0" pause
exit /b %server_exit%
