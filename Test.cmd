@echo off
setlocal
cd /d "%~dp0"
where.exe node.exe >nul 2>&1
if errorlevel 1 (
  echo Node.js 24 is required. See README.md
  pause
  exit /b 2
)
node Tests\reproduce.cjs
set result=%errorlevel%
echo Review finished with code %result%.
pause
exit /b %result%
