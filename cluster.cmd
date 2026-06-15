@echo off
:: Claude Cluster 快捷命令
:: 用法: cluster [start|stop|status|logs|dashboard|submit|run|proxy]

setlocal
cd /d "%~dp0"

if "%1"=="" goto :help

if "%1"=="start" (
    call start.bat
    goto :eof
)

if "%1"=="stop" (
    call start.bat stop
    goto :eof
)

if "%1"=="status" (
    call start.bat status
    goto :eof
)

if "%1"=="logs" (
    call start.bat logs
    goto :eof
)

if "%1"=="dashboard" (
    node src\dashboard.js
    goto :eof
)

if "%1"=="submit" (
    node task-cli.js submit %2
    goto :eof
)

if "%1"=="run" (
    node task-cli.js run %2
    goto :eof
)

if "%1"=="proxy" (
    :: 启动并通过集群代理运行 Claude
    set ANTHROPIC_BASE_URL=http://127.0.0.1:8800
    shift
    set "args="
    :parse_args
    if "%~1"=="" goto :run_proxy
    set "args=%args% %~1"
    shift
    goto :parse_args
    :run_proxy
    claude%args%
    goto :eof
)

:help
echo.
echo  Claude Cluster - 快捷命令
echo.
echo  cluster start              启动集群网关
echo  cluster stop               停止集群
echo  cluster status             查看状态
echo  cluster logs               查看日志
echo  cluster dashboard          监控面板
echo  cluster submit ^<file^>      提交批量任务
echo  cluster run ^<workflow^>     运行工作流
echo  cluster proxy [args]       通过集群代理运行 Claude
echo.
echo  示例:
echo    cluster start
echo    cluster proxy -p "Hello"
echo    cluster submit tasks-example.json
echo    cluster run feature-dev
