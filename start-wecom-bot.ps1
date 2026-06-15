# 启动企业微信 Codex 机器人
Write-Host "Starting WeChat Work Codex Bot..." -ForegroundColor Cyan

# 关闭已有进程
Get-Process -Name node -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 1

# 启动 mimo2codex
Start-Process -FilePath "mimo2codex" -ArgumentList "--no-admin" -WindowStyle Hidden
Write-Host "mimo2codex started" -ForegroundColor Green

# 等待 mimo2codex 启动
Start-Sleep -Seconds 3

# 启动企业微信机器人
Write-Host "Starting WeChat Work bot..." -ForegroundColor Cyan
python "C:\Users\20808\.claude\cluster\wecom-codex-bot.py"
