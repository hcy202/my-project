@echo off
cd /d "%~dp0"
echo Starting 财务管理系统 in dev mode...
set NODE_ENV=development
start cmd /k "npm run dev"
timeout /t 3 /nobreak >nul
npx electron electron/main.ts
pause
