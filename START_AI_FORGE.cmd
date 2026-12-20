@echo off
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [LOI] Khong tim thay Node.js trong PATH. Vui long cai dat Node.js ^>= 22 truoc khi mo AI Forge.
  exit /b 1
)

where npm.cmd >nul 2>nul
if errorlevel 1 (
  echo [LOI] Khong tim thay npm.cmd trong PATH. Vui long kiem tra cai dat Node.js.
  exit /b 1
)

title AI Forge Server (127.0.0.1:3000)
node "%~dp0scripts\launch-local-server.mjs" %*
set "LAUNCH_RC=%ERRORLEVEL%"
exit /b %LAUNCH_RC%
