@echo off
:: Claude Cluster 一键启动
:: 用法: start [gateway|dashboard|status|stop|restart|logs]

setlocal
cd /d "%~dp0"

if "%1"=="stop" (
    echo Stopping cluster...
    pm2 stop claude-cluster-gateway 2>nul
    pm2 delete claude-cluster-gateway 2>nul
    echo Done.
    goto :eof
)

if "%1"=="restart" (
    echo Restarting cluster...
    pm2 restart claude-cluster-gateway 2>nul || pm2 start ecosystem.config.cjs
    goto :eof
)

if "%1"=="status" (
    pm2 status
    echo.
    echo Cluster API Status:
    curl -s http://127.0.0.1:8800/cluster/status 2>nul || echo Gateway not running
    goto :eof
)

if "%1"=="logs" (
    pm2 logs claude-cluster-gateway --lines 50
    goto :eof
)

if "%1"=="dashboard" (
    node src\dashboard.js
    goto :eof
)

:: Default: start gateway
echo Starting Claude Cluster Gateway...
pm2 delete claude-cluster-gateway 2>nul
pm2 start ecosystem.config.cjs
echo.
echo Gateway running at http://127.0.0.1:8800
echo Status: http://127.0.0.1:8800/cluster/status
echo.
echo Commands:
echo   start status    - 查看状态
echo   start logs      - 查看日志
echo   start restart   - 重启
echo   start stop      - 停止
echo   start dashboard - 监控面板
