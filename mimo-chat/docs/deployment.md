# 部署指南

## 本地开发

### 前提条件

- Node.js 18+
- Python 3.9+
- CUDA 11.8+（GPU 推理）

### 启动后端

```bash
cd backend

# 创建虚拟环境
python -m venv venv
source venv/bin/activate  # Linux/macOS
# 或
venv\Scripts\activate  # Windows

# 安装依赖
pip install -r requirements.txt

# 配置环境变量
cp .env.example .env
# 编辑 .env 设置 MODEL_PATH 等

# 启动
uvicorn main:app --reload --port 8000
```

### 启动前端

```bash
cd frontend

# 安装依赖
npm install

# 配置环境变量
cp .env.local.example .env.local
# 编辑 .env.local 设置 NEXT_PUBLIC_API_URL

# 启动
npm run dev
```

访问 http://localhost:3000

## Docker 部署

### 使用 docker-compose（推荐）

```bash
# 1. 配置后端环境变量
cp backend/.env.example backend/.env
# 编辑 backend/.env

# 2. 启动
docker-compose up -d

# 3. 查看日志
docker-compose logs -f
```

### 单独构建

**后端：**
```bash
cd backend
docker build -t mimo-chat-backend .
docker run -p 8000:8000 --gpus all -v ~/.cache/huggingface:/root/.cache/huggingface mimo-chat-backend
```

**前端：**
```bash
cd frontend
docker build -t mimo-chat-frontend .
docker run -p 3000:3000 -e NEXT_PUBLIC_API_URL=http://localhost:8000 mimo-chat-frontend
```

## Vercel 部署（仅前端）

### 一键部署

1. Fork 本仓库
2. 在 Vercel 中导入项目
3. 设置环境变量：
   - `NEXT_PUBLIC_API_URL`：后端 API 地址
4. 部署

### 使用 Vercel CLI

```bash
npm i -g vercel
cd frontend
vercel
```

## 生产环境配置

### 前端环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| NEXT_PUBLIC_API_URL | 后端 API 地址 | http://localhost:8000 |

### 后端环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| MODEL_PATH | 模型路径 | XiaomiMiMo/MiMo-7B-RL-0530 |
| DEVICE | 设备 | auto |
| DTYPE | 数据类型 | auto |
| API_KEY | API 密钥 | 空（不需要认证） |
| PORT | 端口 | 8000 |

### Nginx 反向代理

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }

    location /api/ {
        proxy_pass http://localhost:8000/;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_buffering off;
    }
}
```

## 常见问题

### 模型加载失败

- 检查 `MODEL_PATH` 是否正确
- 确认有足够的磁盘空间（~14GB）
- 确认有足够的 GPU 显存（16GB+）

### CORS 错误

后端已配置允许所有来源。如需限制，修改 `main.py` 中的 CORS 配置。

### 流式输出不工作

- 检查反向代理是否正确配置 SSE
- 确认没有缓冲响应
