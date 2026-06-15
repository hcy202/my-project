# 云端部署指南

## 前置要求

- 云服务器（Linux，推荐 Ubuntu 20.04+ / CentOS 7+）
- Docker 已安装
- Docker Compose 已安装
- 开放端口：3001（API）、5432（数据库，可选）

## 一键部署步骤

### 1. 上传项目到服务器

```bash
# 方式一：使用 scp
scp -r biz-finance/ user@your-server-ip:/opt/

# 方式二：使用 git（如果项目在 git 仓库）
git clone your-repo-url /opt/biz-finance
```

### 2. 进入项目目录

```bash
cd /opt/biz-finance
```

### 3. 修改配置

```bash
# 复制配置文件
cp .env.example .env

# 编辑配置（修改密码和密钥）
nano .env
```

**必须修改的配置：**
- `DB_PASSWORD`：数据库密码
- `JWT_SECRET`：JWT 密钥（改成随机字符串）

### 4. 运行部署脚本

```bash
# 添加执行权限
chmod +x deploy.sh

# 运行部署
./deploy.sh
```

### 5. 初始化数据库

```bash
# 进入容器
docker-compose exec server sh

# 生成 Prisma Client
cd packages/database && npx prisma generate

# 运行数据库迁移
npx prisma migrate dev --name init

# 初始化示例数据
npx tsx prisma/seed.ts

# 退出容器
exit
```

## 访问服务

部署完成后，可以通过以下地址访问：

- **API 服务**: `http://your-server-ip:3001`
- **健康检查**: `http://your-server-ip:3001/health`

## 修改桌面应用连接地址

修改桌面应用的 API 地址，指向你的云服务器：

```typescript
// apps/desktop/src/utils/api.ts
const API_BASE_URL = 'http://your-server-ip:3001';
```

然后重新打包桌面应用。

## 常用命令

```bash
# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f

# 查看 API 日志
docker-compose logs -f server

# 停止服务
docker-compose down

# 重启服务
docker-compose restart

# 备份数据库
docker-compose exec postgres pg_dump -U bizfinance biz_finance > backup_$(date +%Y%m%d).sql

# 恢复数据库
cat backup.sql | docker-compose exec -T postgres psql -U bizfinance biz_finance
```

## 安全建议

1. **修改默认密码**：部署后立即修改 admin 密码
2. **配置防火墙**：只开放必要端口（3001）
3. **使用 HTTPS**：配置 Nginx 反向代理 + SSL 证书
4. **定期备份**：设置定时任务备份数据库

## Nginx 反向代理配置（可选）

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## 故障排查

### 服务无法启动

```bash
# 查看详细日志
docker-compose logs server

# 检查端口占用
netstat -tlnp | grep 3001

# 重新构建
docker-compose build --no-cache
```

### 数据库连接失败

```bash
# 检查数据库状态
docker-compose exec postgres pg_isready

# 测试连接
docker-compose exec postgres psql -U bizfinance -d biz_finance
```
