@echo off
setlocal
title Ace Attorney Offline Editor - close this window to stop
cd /d "%~dp0"
set PORT=8123
set URL=http://localhost:%PORT%/manager.php

if not exist "php\php.exe" (
    echo First start: getting PHP. This needs the internet once.
    powershell -NoProfile -ExecutionPolicy Bypass -File "local\get-php.ps1" || goto failed
)

php\php.exe -v >nul 2>&1
if errorlevel 1 (
    echo PHP cannot start. Windows probably needs the Microsoft Visual C++ runtime.
    echo Install it from https://aka.ms/vs/17/release/vc_redist.x64.exe then try again.
    goto failed
)

rem Already running? Just open the page.
netstat -ano -p TCP | findstr /c:"127.0.0.1:%PORT% " | findstr LISTENING >nul && (
    start "" "%URL%"
    exit /b 0
)

rem Tell OneDrive to always keep these files on this PC.
attrib +P -U "%~dp0*" /S /D >nul 2>&1

copy /y "local\php.ini" "php\php.ini" >nul
php\php.exe local\prepare.php || goto failed

echo.
echo Ace Attorney Offline Editor is running at %URL%
echo Keep this window open while you work. Close it to stop.
echo.
start "" /b cmd /c "ping -n 2 127.0.0.1 >nul & start "" "%URL%""
php\php.exe -q -d "error_log=%~dp0php\errors.log" -S 127.0.0.1:%PORT% -t app local\router.php
echo The editor has stopped.

:failed
echo.
pause
