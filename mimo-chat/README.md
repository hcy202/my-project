# MIMO Chat

> 基于小米 MiMo 大模型的开源聊天界面，兼容 OpenAI API 格式。

[![License](https://img.shields.io/badge/Frontend-MIT-blue.svg)](frontend/LICENSE)
[![License](https://img.shields.io/badge/Backend-Apache%202.0-green.svg)](backend/LICENSE)

## 特性

- 🚀 流式输出（SSE）
- 📝 Markdown 渲染 + 代码高亮
- 💬 多轮对话管理
- 🌓 深色/浅色主题
- ⚙️ 可配置 API 地址、密钥、系统提示词
- 📱 移动端响应式
- 🐳 Docker 一键部署
- ▲ Vercel 一键部署

## 快速开始

### 本地开发

```bash
# 1. 克隆仓库
git clone https://github.com/hcy202/mimo-chat.git
cd mimo-chat

# 2. 启动后端
cd backend
pip install -r requirements.txt
cp .env.example .env
uvicorn main:app --reload --port 8000

# 3. 启动前端（新终端）
cd frontend
npm install
cp .env.local.example .env.local
npm run dev
```

访问 http://localhost:3000

### Docker 部署

```bash
docker-compose up -d
```

### Vercel 部署（仅前端）

点击按钮一键部署前端到 Vercel：

![Deploy with Vercel](https://vercel.com/button)

## 项目结构

```
mimo-chat/
├── frontend/          # Next.js 前端
│   ├── app/           # App Router 页面
│   ├── components/    # React 组件
│   ├── lib/           # 工具库
│   └── public/        # 静态资源
├── backend/           # FastAPI 后端
│   ├── main.py        # API 服务
│   └── requirements.txt
├── docs/              # 文档
├── docker-compose.yml
└── README.md
```

## 文档

- [API 文档](docs/API.md)
- [部署指南](docs/deployment.md)
- [贡献指南](CONTRIBUTING.md)

## 许可证

- 前端代码：[MIT](frontend/LICENSE)
- 后端代码：[Apache 2.0](backend/LICENSE)

## 致谢

- [XiaomiMiMo](https://huggingface.co/XiaomiMiMo) - MiMo 模型
- [Next.js](https://nextjs.org/) - 前端框架
- [FastAPI](https://fastapi.tiangolo.com/) - 后端框架
