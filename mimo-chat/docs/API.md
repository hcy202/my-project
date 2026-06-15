# API 文档

MIMO Chat 后端提供 OpenAI 兼容的 API 接口。

## 基础信息

| 项目 | 说明 |
|------|------|
| 基础 URL | `http://localhost:8000` |
| 认证方式 | Bearer Token（可选） |
| 内容类型 | `application/json` |

## 接口列表

### 获取服务信息

```
GET /
```

**响应示例：**
```json
{
  "name": "MIMO Chat API",
  "version": "1.0.0",
  "model": "XiaomiMiMo/MiMo-7B-RL-0530",
  "status": "ready"
}
```

### 列出模型

```
GET /v1/models
```

**响应示例：**
```json
{
  "object": "list",
  "data": [
    {
      "id": "MiMo-7B-RL-0530",
      "object": "model",
      "created": 1718000000,
      "owned_by": "xiaomi"
    }
  ]
}
```

### 聊天补全

```
POST /v1/chat/completions
```

**请求参数：**

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| model | string | 否 | MiMo-7B-RL-0530 | 模型名称 |
| messages | array | 是 | - | 消息列表 |
| temperature | float | 否 | 0.6 | 温度 (0-2) |
| max_tokens | integer | 否 | 2048 | 最大输出长度 |
| top_p | float | 否 | 0.9 | Top-p 采样 |
| stream | boolean | 否 | false | 是否流式输出 |

**messages 格式：**
```json
{
  "messages": [
    {"role": "system", "content": "你是一个有帮助的助手"},
    {"role": "user", "content": "你好"}
  ]
}
```

**非流式响应：**
```json
{
  "id": "chatcmpl-abc123",
  "object": "chat.completion",
  "created": 1718000000,
  "model": "MiMo-7B-RL-0530",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "你好！有什么可以帮助你的吗？"
      },
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 10,
    "completion_tokens": 20,
    "total_tokens": 30
  }
}
```

**流式响应（SSE）：**
```
data: {"id":"chatcmpl-abc123","object":"chat.completion.chunk","choices":[{"delta":{"content":"你"},"index":0}]}

data: {"id":"chatcmpl-abc123","object":"chat.completion.chunk","choices":[{"delta":{"content":"好"},"index":0}]}

data: {"id":"chatcmpl-abc123","object":"chat.completion.chunk","choices":[{"delta":{},"finish_reason":"stop","index":0}]}

data: [DONE]
```

## 错误码

| 状态码 | 说明 |
|--------|------|
| 200 | 成功 |
| 401 | 认证失败 |
| 422 | 请求参数错误 |
| 500 | 服务器内部错误 |

## 使用示例

### cURL

```bash
curl http://localhost:8000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{
    "model": "MiMo-7B-RL-0530",
    "messages": [{"role": "user", "content": "你好"}],
    "stream": false
  }'
```

### Python

```python
import requests

response = requests.post(
    "http://localhost:8000/v1/chat/completions",
    json={
        "model": "MiMo-7B-RL-0530",
        "messages": [{"role": "user", "content": "你好"}],
    },
)
print(response.json()["choices"][0]["message"]["content"])
```

### Python 流式

```python
import requests
import json

response = requests.post(
    "http://localhost:8000/v1/chat/completions",
    json={
        "model": "MiMo-7B-RL-0530",
        "messages": [{"role": "user", "content": "你好"}],
        "stream": True,
    },
    stream=True,
)

for line in response.iter_lines():
    if line:
        line = line.decode("utf-8")
        if line.startswith("data: ") and line != "data: [DONE]":
            data = json.loads(line[6:])
            content = data["choices"][0]["delta"].get("content", "")
            print(content, end="", flush=True)
```
