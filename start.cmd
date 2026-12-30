@echo off
rem Repeat: start the app. Double-click this file.
rem Installs what is needed the first time, starts the app and opens it in your browser.
rem Your iPhone (same Wi-Fi) can open the "Network" address shown below.
cd /d "%~dp0"
title Repeat
where pnpm >nul 2>nul || (echo pnpm is not installed. See README.md. & pause & exit /b 1)
if not exist node_modules (
  echo First start: installing, this takes a minute...
  call pnpm install || (pause & exit /b 1)
)
start "" http://localhost:5173/
call pnpm dev
pause
