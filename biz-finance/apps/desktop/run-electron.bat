@echo off
cd /d "%~dp0"
echo Starting 财务管理系统...
set NODE_ENV=production
npx electron dist-electron/main.js
pause
