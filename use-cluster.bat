@echo off
:: 通过集群代理使用 Claude Code
:: 用法: use-cluster "你的问题"

setlocal
cd /d "%~dp0"

:: 检查网关是否运行
curl -s http://127.0.0.1:8800/cluster/health >nul 2>&1
if errorlevel 1 (
    echo Cluster gateway not running. Starting...
    call start.bat
    timeout /t 3 /nobreak >nul
)

:: 通过集群代理调用 Claude Code
set ANTHROPIC_BASE_URL=http://127.0.0.1:8800
claude -p "%~1"
