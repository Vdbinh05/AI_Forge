@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js not found in PATH. Please install Node.js ^>= 22 first.
  exit /b 1
)

if not exist "node_modules" (
  echo [INFO] Installing locked dependencies via npm ci...
  call npm.cmd ci
  if errorlevel 1 exit /b 1
)

call npm.cmd run sync:assets
if errorlevel 1 exit /b 1

if not exist ".next\BUILD_ID" (
  echo [INFO] Production build not found; building AI Forge V2...
  call npm.cmd run build
  if errorlevel 1 exit /b 1
)

echo [INFO] Starting AI Forge V2 at http://127.0.0.1:3000
call npm.cmd run start
