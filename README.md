# Claude 集群

多 Agent 协作、并行任务处理、API 负载均衡系统。

## 快速开始

```bash
# 1. 启动 API 网关（负载均衡器）
node task-cli.js gateway

# 2. 新终端 - 打开监控面板
node task-cli.js dashboard

# 3. 查看集群状态
node task-cli.js status
```

## 完整启动

```bash
# 启动集群（网关 + 任务分发器）
node task-cli.js start
```

## 命令

| 命令 | 说明 |
|------|------|
| `cluster start` | 启动完整集群（网关 + 分发器） |
| `cluster gateway` | 仅启动 API 网关 |
| `cluster dashboard` | 打开监控面板 |
| `cluster status` | 查看集群状态 |
| `cluster submit <file>` | 提交批量任务 |
| `cluster run <workflow>` | 运行工作流 |
| `cluster workflows` | 列出可用工作流 |
| `cluster queue` | 查看任务队列 |

## 架构

```
┌─────────────────────────────────────────────────┐
│                  Claude 集群                      │
├─────────────────────────────────────────────────┤
│                                                   │
│  ┌──────────────┐    ┌──────────────────────┐    │
│  │  API Gateway  │───→│  负载均衡器           │    │
│  │  :8800        │    │  加权轮询 + 健康检查  │    │
│  └──────────────┘    └──────────────────────┘    │
│         │                      │                  │
│         ▼                      ▼                  │
│  ┌──────────────┐    ┌──────────────────────┐    │
│  │  任务调度器   │───→│  Agent 池             │    │
│  │  优先级队列   │    │  architect/coder/...  │    │
│  └──────────────┘    └──────────────────────┘    │
│         │                      │                  │
│         ▼                      ▼                  │
│  ┌──────────────┐    ┌──────────────────────┐    │
│  │  工作流引擎   │    │  监控面板             │    │
│  │  DAG 编排     │    │  实时状态             │    │
│  └──────────────┘    └──────────────────────┘    │
│                                                   │
└─────────────────────────────────────────────────┘
```

## 配置

### `config.yaml` — 集群配置
- 负载均衡算法、健康检查间隔
- 任务并发数、超时设置
- Agent 池配置

### `endpoints.yaml` — API 端点注册
添加多个 Claude API 端点，按权重分发请求。

### `agents.yaml` — Agent 角色定义
定义不同类型的 Agent 及其能力。

## 工作流

预定义工作流位于 `workflows/` 目录：

| 工作流 | 说明 |
|--------|------|
| `feature-dev` | 功能开发：设计→实现→审查→测试 |
| `bug-fix` | Bug 修复：诊断→修复→验证 |
| `code-review` | 代码审查：质量+安全+性能+测试 |

### 提交批量任务

创建 `tasks.json`：
```json
[
  {
    "type": "coder",
    "payload": { "prompt": "实现用户登录功能" },
    "priority": 3
  },
  {
    "type": "reviewer",
    "payload": { "prompt": "审查 auth 模块" },
    "priority": 5
  }
]
```

```bash
node task-cli.js submit tasks.json
```

## 使用你的 API

### 环境变量

```bash
# MiMo API（已在 settings.json 配置）
export MIMO_API_KEY="your-key"

# DeepSeek API
export DEEPSEEK_API_KEY="your-key"

# Anthropic 官方
export ANTHROPIC_API_KEY="your-key"
```

### 添加新端点

编辑 `endpoints.yaml`，添加新的 API 端点：

```yaml
endpoints:
  - id: "my-provider"
    name: "我的 Provider"
    url: "https://api.example.com"
    api_key_env: "MY_API_KEY"
    weight: 2
    max_concurrency: 5
    timeout_ms: 120000
```

## 文件结构

```
~/.claude/cluster/
├── config.yaml          # 集群主配置
├── endpoints.yaml       # API 端点注册
├── agents.yaml          # Agent 角色定义
├── workflows/           # 预定义工作流
│   ├── feature-dev.yaml
│   ├── bug-fix.yaml
│   └── code-review.yaml
├── src/
│   ├── utils.js         # 工具函数
│   ├── load-balancer.js # 负载均衡器
│   ├── task-queue.js    # 任务队列
│   ├── dispatcher.js    # 任务分发器
│   ├── workflow-engine.js # 工作流引擎
│   └── dashboard.js     # 监控面板
├── task-cli.js          # CLI 入口
├── package.json
└── README.md
```
