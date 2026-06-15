# 启动 mimo2codex + Codex 一键脚本
# 先关闭已有的 mimo2codex 和 codex 进程
Stop-Process -Name node -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 1

# 后台启动 mimo2codex
Start-Process -FilePath "mimo2codex" -ArgumentList "--no-admin" -WindowStyle Hidden

# 等待 mimo2codex 启动
Start-Sleep -Seconds 3

# 启动 codex
Write-Host "MiMo 代理已启动，正在启动 Codex..." -ForegroundColor Green
codex
