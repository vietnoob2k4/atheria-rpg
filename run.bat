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
for /f %%i in ('node --env-file-if-exists=.env -e "console.log(Number(process.env.PORT)||4173)"') do set "PORT_NUM=%%i"
for /f "tokens=5" %%p in ('netstat -ano -p tcp ^| findstr /R /C:":%PORT_NUM% .*LISTENING"') do (
    if not "%%p"=="0" (
        echo Cong %PORT_NUM% dang bi chiem ^(PID %%p^). Dang tat tien trinh cu...
        taskkill /F /PID %%p >nul 2>&1
    )
)
echo Dang khoi dong Aetheria. Nhan Ctrl+C de dung.
node --env-file-if-exists=.env server.mjs
set "server_exit=%errorlevel%"
if not "%server_exit%"=="0" pause
exit /b %server_exit%
