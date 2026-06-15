# 小微企业财务管理系统 (biz-finance)

面向小微企业的本地优先财务管理桌面应用，支持发票管理、应收应付、财务报表。

## 功能特性

- 📊 **工作台** - 数据概览，快速了解财务状况
- 📄 **发票管理** - 进项/销项发票录入、查询、统计
- 👥 **客户管理** - 客户信息维护
- 🏭 **供应商管理** - 供应商信息维护
- 💰 **应收账款** - 应收登记、收款、账龄分析
- 💸 **应付账款** - 应付登记、付款、账龄分析
- 📈 **报表中心** - 利润表、账龄分析报表
- ⚙️ **系统设置** - 公司信息、用户管理

## 技术栈

| 层 | 技术 |
|---|---|
| 桌面端 | Electron + React + Ant Design |
| 后端 | Node.js + Fastify |
| 数据库 | SQLite (Prisma ORM) |
| 状态管理 | Zustand |
| 图表 | ECharts |

## 项目结构

```
biz-finance/
├── apps/
│   ├── desktop/        # Electron 桌面应用
│   └── server/         # 后端 API 服务
├── packages/
│   ├── shared/         # 共享类型和工具
│   └── database/       # Prisma 数据库
└── pnpm-workspace.yaml
```

## 快速开始

### 前置要求

- Node.js >= 20.0.0
- pnpm >= 9.0.0

### 安装依赖

```bash
cd biz-finance
pnpm install
```

### 初始化数据库

```bash
# 生成 Prisma Client
pnpm db:migrate

# 初始化示例数据
pnpm db:seed
```

### 启动开发

```bash
# 启动后端服务
pnpm dev:server

# 新终端，启动桌面应用
pnpm dev
```

### 默认账号

- 用户名: `admin`
- 密码: `admin123`

## 开发指南

### 常用命令

```bash
pnpm dev              # 启动桌面应用开发
pnpm dev:server       # 启动后端开发
pnpm build            # 构建桌面应用
pnpm db:migrate       # 数据库迁移
pnpm db:seed          # 初始化数据
pnpm db:studio        # 打开数据库管理界面
pnpm lint             # 代码检查
pnpm format           # 代码格式化
```

### API 文档

启动后端后访问: `http://localhost:3001/docs`

## 构建打包

```bash
pnpm build
```

打包后的安装包在 `apps/desktop/release/` 目录。

## 许可证

MIT
