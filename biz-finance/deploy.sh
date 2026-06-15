#!/bin/bash

# 小微企业财务管理系统 - 一键部署脚本

set -e

echo "🚀 开始部署小微企业财务管理系统..."

# 检查 Docker 是否安装
if ! command -v docker &> /dev/null; then
    echo "❌ Docker 未安装，请先安装 Docker"
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose 未安装，请先安装 Docker Compose"
    exit 1
fi

# 检查 .env 文件
if [ ! -f .env ]; then
    echo "📝 创建 .env 文件..."
    cp .env.example .env
    echo "⚠️  请编辑 .env 文件修改密码和密钥"
fi

# 停止旧容器
echo "🛑 停止旧容器..."
docker-compose down

# 拉取最新镜像
echo "📥 拉取最新镜像..."
docker-compose pull

# 构建镜像
echo "🔨 构建镜像..."
docker-compose build

# 启动服务
echo "🚀 启动服务..."
docker-compose up -d

# 等待服务启动
echo "⏳ 等待服务启动..."
sleep 10

# 检查服务状态
echo "📊 服务状态："
docker-compose ps

# 初始化数据库
echo "🗄️  初始化数据库..."
docker-compose exec -T server node -e "
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
    try {
        await prisma.\$connect();
        console.log('✅ 数据库连接成功');
    } catch (e) {
        console.error('❌ 数据库连接失败:', e);
    } finally {
        await prisma.\$disconnect();
    }
}
main();
"

echo ""
echo "✅ 部署完成！"
echo ""
echo "📌 访问地址："
echo "   API: http://$(hostname -I | awk '{print $1}'):3001"
echo ""
echo "📌 默认账号："
echo "   用户名: admin"
echo "   密码: admin123"
echo ""
echo "📌 常用命令："
echo "   查看日志: docker-compose logs -f"
echo "   停止服务: docker-compose down"
echo "   重启服务: docker-compose restart"
echo "   备份数据库: docker-compose exec postgres pg_dump -U bizfinance biz_finance > backup.sql"
