# Claude Cluster 一键启动
cd ~/.claude/cluster
pm2 start ecosystem.config.cjs 2>$null | Out-Null
$env:ANTHROPIC_BASE_URL="http://127.0.0.1:8800"
claude
