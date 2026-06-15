#!/bin/bash
# 小微企业财务管理系统 - 云服务器一键部署脚本
# 服务器: Ubuntu/Debian

set -e

echo "=========================================="
echo "  小微企业财务管理系统 - 云服务器部署"
echo "=========================================="

# 1. 更新系统
echo "[1/6] 更新系统包..."
apt-get update -y
apt-get upgrade -y

# 2. 安装 Node.js 20
echo "[2/6] 安装 Node.js 20..."
if ! command -v node &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
    apt-get install -y nodejs
fi
echo "Node.js 版本: $(node -v)"
echo "npm 版本: $(npm -v)"

# 3. 安装 pnpm
echo "[3/6] 安装 pnpm..."
if ! command -v pnpm &> /dev/null; then
    npm install -g pnpm
fi
echo "pnpm 版本: $(pnpm -v)"

# 4. 安装 PM2（进程管理）
echo "[4/6] 安装 PM2..."
if ! command -v pm2 &> /dev/null; then
    npm install -g pm2
fi

# 5. 克隆项目（如果不存在）
echo "[5/6] 部署项目..."
DEPLOY_DIR="/opt/biz-finance"

if [ ! -d "$DEPLOY_DIR" ]; then
    mkdir -p $DEPLOY_DIR
fi

# 创建项目结构
cd $DEPLOY_DIR

# 创建 package.json
cat > package.json << 'EOF'
{
  "name": "biz-finance",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "pnpm --filter @biz-finance/server dev",
    "start": "pnpm --filter @biz-finance/server start",
    "build": "pnpm --filter @biz-finance/server build"
  }
}
EOF

# 创建 pnpm-workspace.yaml
cat > pnpm-workspace.yaml << 'EOF'
packages:
  - 'apps/*'
  - 'packages/*'
EOF

# 创建目录结构
mkdir -p apps/server/src/routes
mkdir -p apps/server/src/services
mkdir -p packages/database/prisma

echo "项目目录结构已创建"

# 6. 配置环境变量
echo "[6/6] 配置环境变量..."
cat > apps/server/.env << 'EOF'
# 服务器配置
PORT=3001
HOST=0.0.0.0

# JWT 密钥
JWT_SECRET=biz-finance-jwt-secret-key-2024-very-secure

# CORS 配置（允许所有来源）
CORS_ORIGIN=*

# 环境
NODE_ENV=production

# 数据库
DATABASE_URL=file:./prisma/dev.db

# AI 配置（小米 MiMo）
MIMO_API_URL=https://token-plan-cn.xiaomimimo.com/anthropic
MIMO_API_KEY=tp-cuwcqof18ndr5v8x65waw80shi5rtu29ws6rvq9t542pnoyy
MIMO_MODEL=mimo-v2.5-pro
EOF

echo ""
echo "=========================================="
echo "  基础环境安装完成！"
echo "=========================================="
echo ""
echo "下一步："
echo "1. 将项目代码上传到 $DEPLOY_DIR"
echo "2. 运行: cd $DEPLOY_DIR && pnpm install"
echo "3. 运行: cd packages/database && pnpm prisma generate && pnpm prisma migrate dev"
echo "4. 运行: cd packages/database && pnpm db:seed"
echo "5. 运行: cd apps/server && pm2 start pnpm --name biz-finance -- dev"
echo ""
echo "或者运行完整部署命令："
echo "  cd $DEPLOY_DIR && bash deploy-complete.sh"
