@echo off
cd /d "%~dp0"
echo Starting 财务管理系统...
npx vite --host 0.0.0.0 --port 5173
pause
