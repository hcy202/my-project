"""
MIMO Chat Backend - OpenAI 兼容的 API 服务

提供 /v1/chat/completions 接口，兼容 OpenAI API 格式。
支持流式输出（SSE）。

使用方式:
    uvicorn main:app --host 0.0.0.0 --port 8000
"""

import json
import os
import time
import uuid
from typing import Optional

import torch
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

load_dotenv()

# ============================================================
# 配置
# ============================================================

MODEL_PATH = os.getenv("MODEL_PATH", "XiaomiMiMo/MiMo-7B-RL-0530")
DEVICE = os.getenv("DEVICE", "auto")
DTYPE = os.getenv("DTYPE", "auto")
API_KEY = os.getenv("API_KEY", "")
PORT = int(os.getenv("PORT", "8000"))

# ============================================================
# 数据模型
# ============================================================

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatCompletionRequest(BaseModel):
    model: str = "MiMo-7B-RL-0530"
    messages: list[ChatMessage]
    temperature: float = 0.6
    max_tokens: int = 2048
    top_p: float = 0.9
    stream: bool = False

class ChatCompletionChoice(BaseModel):
    index: int = 0
    message: ChatMessage
    finish_reason: str = "stop"

class ChatCompletionUsage(BaseModel):
    prompt_tokens: int = 0
    completion_tokens: int = 0
    total_tokens: int = 0

class ChatCompletionResponse(BaseModel):
    id: str
    object: str = "chat.completion"
    created: int
    model: str
    choices: list[ChatCompletionChoice]
    usage: ChatCompletionUsage

# ============================================================
# 模型管理
# ============================================================

class ModelManager:
    """模型管理器 - 延迟加载模型"""

    def __init__(self):
        self.model = None
        self.tokenizer = None
        self.device = None
        self._loaded = False

    def _resolve_device(self) -> str:
        if DEVICE == "auto":
            if torch.cuda.is_available():
                return "cuda"
            return "cpu"
        return DEVICE

    def _resolve_dtype(self) -> torch.dtype:
        if DTYPE == "auto":
            return torch.float16 if torch.cuda.is_available() else torch.float32
        return getattr(torch, DTYPE)

    def load(self):
        """加载模型"""
        if self._loaded:
            return

        from transformers import AutoModelForCausalLM, AutoTokenizer

        print(f"正在加载模型: {MODEL_PATH}")
        self.device = self._resolve_device()
        dtype = self._resolve_dtype()

        self.tokenizer = AutoTokenizer.from_pretrained(
            MODEL_PATH, trust_remote_code=True
        )

        self.model = AutoModelForCausalLM.from_pretrained(
            MODEL_PATH,
            trust_remote_code=True,
            torch_dtype=dtype,
            device_map=self.device if self.device != "cpu" else None,
        )

        if self.device == "cpu":
            self.model = self.model.to(self.device)

        self.model.eval()
        self._loaded = True
        print(f"模型加载完成 (device={self.device}, dtype={dtype})")

    def generate(self, messages: list[dict], **kwargs) -> str:
        """生成回复"""
        if not self._loaded:
            self.load()

        input_text = self.tokenizer.apply_chat_template(
            messages, tokenize=False, add_generation_prompt=True
        )
        inputs = self.tokenizer(input_text, return_tensors="pt").to(self.device)

        with torch.no_grad():
            outputs = self.model.generate(
                **inputs,
                max_new_tokens=kwargs.get("max_tokens", 2048),
                temperature=kwargs.get("temperature", 0.6),
                top_p=kwargs.get("top_p", 0.9),
                do_sample=kwargs.get("temperature", 0.6) > 0,
            )

        input_length = inputs["input_ids"].shape[1]
        generated = outputs[0][input_length:]
        return self.tokenizer.decode(generated, skip_special_tokens=True)

    def stream_generate(self, messages: list[dict], **kwargs):
        """流式生成"""
        if not self._loaded:
            self.load()

        from transformers import TextIteratorStreamer
        import threading

        input_text = self.tokenizer.apply_chat_template(
            messages, tokenize=False, add_generation_prompt=True
        )
        inputs = self.tokenizer(input_text, return_tensors="pt").to(self.device)

        streamer = TextIteratorStreamer(
            self.tokenizer, skip_prompt=True, skip_special_tokens=True
        )

        generation_kwargs = {
            **inputs,
            "max_new_tokens": kwargs.get("max_tokens", 2048),
            "temperature": kwargs.get("temperature", 0.6),
            "top_p": kwargs.get("top_p", 0.9),
            "do_sample": kwargs.get("temperature", 0.6) > 0,
            "streamer": streamer,
        }

        thread = threading.Thread(target=self.model.generate, kwargs=generation_kwargs)
        thread.start()

        for text in streamer:
            yield text

        thread.join()

# 全局模型实例
model_manager = ModelManager()

# ============================================================
# FastAPI 应用
# ============================================================

app = FastAPI(
    title="MIMO Chat API",
    description="OpenAI 兼容的 MIMO 模型 API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================================
# 认证
# ============================================================

async def verify_api_key(request: Request):
    """验证 API 密钥"""
    if not API_KEY:
        return

    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        token = auth[7:]
        if token == API_KEY:
            return

    raise HTTPException(status_code=401, detail="Invalid API key")

# ============================================================
# 路由
# ============================================================

@app.get("/")
async def root():
    return {
        "name": "MIMO Chat API",
        "version": "1.0.0",
        "model": MODEL_PATH,
        "status": "ready" if model_manager._loaded else "standby",
    }

@app.get("/v1/models")
async def list_models():
    """列出可用模型"""
    return {
        "object": "list",
        "data": [
            {
                "id": MODEL_PATH.split("/")[-1],
                "object": "model",
                "created": int(time.time()),
                "owned_by": "xiaomi",
            }
        ],
    }

@app.post("/v1/chat/completions")
async def chat_completions(
    request: ChatCompletionRequest,
    _: None = Depends(verify_api_key),
):
    """聊天补全接口（兼容 OpenAI 格式）"""

    messages = [{"role": m.role, "content": m.content} for m in request.messages]

    if request.stream:
        return StreamingResponse(
            stream_response(request.model, messages, request),
            media_type="text/event-stream",
        )

    # 非流式
    content = model_manager.generate(
        messages,
        max_tokens=request.max_tokens,
        temperature=request.temperature,
        top_p=request.top_p,
    )

    return ChatCompletionResponse(
        id=f"chatcmpl-{uuid.uuid4().hex[:8]}",
        created=int(time.time()),
        model=request.model,
        choices=[
            ChatCompletionChoice(
                message=ChatMessage(role="assistant", content=content)
            )
        ],
        usage=ChatCompletionUsage(
            prompt_tokens=0,
            completion_tokens=0,
            total_tokens=0,
        ),
    )

async def stream_response(model: str, messages: list, request: ChatCompletionRequest):
    """SSE 流式响应"""
    chat_id = f"chatcmpl-{uuid.uuid4().hex[:8]}"

    try:
        for chunk in model_manager.stream_generate(
            messages,
            max_tokens=request.max_tokens,
            temperature=request.temperature,
            top_p=request.top_p,
        ):
            data = {
                "id": chat_id,
                "object": "chat.completion.chunk",
                "created": int(time.time()),
                "model": model,
                "choices": [
                    {
                        "index": 0,
                        "delta": {"content": chunk},
                        "finish_reason": None,
                    }
                ],
            }
            yield f"data: {json.dumps(data)}\n\n"

        # 结束标记
        data = {
            "id": chat_id,
            "object": "chat.completion.chunk",
            "created": int(time.time()),
            "model": model,
            "choices": [
                {
                    "index": 0,
                    "delta": {},
                    "finish_reason": "stop",
                }
            ],
        }
        yield f"data: {json.dumps(data)}\n\n"
        yield "data: [DONE]\n\n"

    except Exception as e:
        error_data = {"error": {"message": str(e), "type": "server_error"}}
        yield f"data: {json.dumps(error_data)}\n\n"

# ============================================================
# 启动
# ============================================================

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=PORT)
