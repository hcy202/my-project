#!/bin/bash
# 小微企业财务管理系统 - 完整部署脚本
# 在服务器上运行此脚本

set -e

echo "=========================================="
echo "  开始完整部署..."
echo "=========================================="

DEPLOY_DIR="/opt/biz-finance"
cd $DEPLOY_DIR

# 1. 安装依赖
echo "[1/5] 安装项目依赖..."
pnpm install

# 2. 生成 Prisma Client
echo "[2/5] 生成数据库客户端..."
cd packages/database
pnpm prisma generate

# 3. 运行数据库迁移
echo "[3/5] 初始化数据库..."
pnpm prisma migrate dev --name init

# 4. 填充示例数据
echo "[4/5] 填充示例数据..."
pnpm db:seed

# 5. 启动服务
echo "[5/5] 启动后端服务..."
cd $DEPLOY_DIR/apps/server

# 使用 PM2 启动
pm2 delete biz-finance 2>/dev/null || true
pm2 start pnpm --name biz-finance -- dev

# 保存 PM2 配置
pm2 save

echo ""
echo "=========================================="
echo "  部署完成！"
echo "=========================================="
echo ""
echo "服务状态："
pm2 status
echo ""
echo "API 地址: http://$(curl -s ifconfig.me):3001"
echo "健康检查: http://$(curl -s ifconfig.me):3001/health"
echo ""
echo "常用命令："
echo "  查看日志: pm2 logs biz-finance"
echo "  重启服务: pm2 restart biz-finance"
echo "  停止服务: pm2 stop biz-finance"
