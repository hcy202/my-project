#!/usr/bin/env python3
"""
企业微信机器人 - 连接 mimo2codex (MiMo)
接收企业微信消息 -> 转发给 mimo2codex -> 返回回复
"""

import json
import hashlib
import time
import requests
from flask import Flask, request, jsonify
from threading import Thread

app = Flask(__name__)

# ========== 配置 ==========

# 企业微信机器人 Webhook Key（创建机器人时获得）
WECOM_WEBHOOK_KEY = "YOUR_WEBHOOK_KEY"

# mimo2codex 代理地址
MIMO2CODEX_URL = "http://127.0.0.1:8788/v1/responses"

# mimo2codex 认证 token
MIMO2CODEX_TOKEN = "mimo2codex-local"

# MiMo 模型名称
MODEL_NAME = "mimo-v2.5-pro"

# 存储对话历史（按用户）
conversation_history = {}

# ===========================


def send_to_mimo(user_id, message):
    """发送消息到 mimo2codex 并获取回复"""
    # 获取或创建用户对话历史
    if user_id not in conversation_history:
        conversation_history[user_id] = []

    # 添加用户消息到历史
    conversation_history[user_id].append({
        "role": "user",
        "content": message
    })

    # 只保留最近 10 轮对话
    if len(conversation_history[user_id]) > 20:
        conversation_history[user_id] = conversation_history[user_id][-20:]

    # 构建请求
    payload = {
        "model": MODEL_NAME,
        "input": message,
        "instructions": "你是一个有用的AI助手，请用中文回答问题。保持回答简洁明了。",
        "max_output_tokens": 2000
    }

    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {MIMO2CODEX_TOKEN}"
    }

    try:
        response = requests.post(
            MIMO2CODEX_URL,
            json=payload,
            headers=headers,
            timeout=60
        )
        response.raise_for_status()
        result = response.json()

        # 提取回复内容
        if "output" in result:
            for item in result["output"]:
                if item.get("type") == "message":
                    content = item.get("content", [])
                    for c in content:
                        if c.get("type") == "output_text":
                            reply = c.get("text", "")
                            # 添加助手回复到历史
                            conversation_history[user_id].append({
                                "role": "assistant",
                                "content": reply
                            })
                            return reply

        return "抱歉，我无法处理您的请求。"

    except Exception as e:
        print(f"Error calling mimo2codex: {e}")
        return f"处理请求时出错: {str(e)}"


def send_wecom_message(content):
    """通过 Webhook 发送消息到企业微信群"""
    url = f"https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key={WECOM_WEBHOOK_KEY}"

    payload = {
        "msgtype": "text",
        "text": {
            "content": content
        }
    }

    try:
        response = requests.post(url, json=payload, timeout=10)
        return response.json()
    except Exception as e:
        print(f"Error sending to WeChat Work: {e}")
        return {"error": str(e)}


@app.route("/webhook", methods=["POST"])
def webhook():
    """接收企业微信消息的 Webhook"""
    data = request.json

    # 验证消息格式
    if "msgtype" not in data:
        return jsonify({"error": "Invalid message format"}), 400

    msg_type = data.get("msgtype")

    # 处理文本消息
    if msg_type == "text":
        text_content = data.get("text", {}).get("content", "")
        user_id = data.get("from", {}).get("userid", "unknown")

        print(f"Received from {user_id}: {text_content}")

        # 发送到 mimo2codex 并获取回复
        reply = send_to_mimo(user_id, text_content)

        print(f"Reply: {reply[:100]}...")

        # 发送回复到企业微信群
        send_wecom_message(reply)

        return jsonify({"status": "ok"})

    # 处理其他消息类型
    else:
        send_wecom_message("目前只支持文本消息，请发送文字内容。")
        return jsonify({"status": "unsupported message type"})


@app.route("/health", methods=["GET"])
def health():
    """健康检查"""
    return jsonify({"status": "healthy"})


if __name__ == "__main__":
    print("=" * 50)
    print("企业微信 Codex 机器人")
    print("=" * 50)
    print(f"Webhook 地址: http://localhost:5000/webhook")
    print(f"mimo2codex 地址: {MIMO2CODEX_URL}")
    print(f"模型: {MODEL_NAME}")
    print("=" * 50)
    print("\n请确保:")
    print("1. mimo2codex 已启动 (mimo2codex --no-admin)")
    print("2. 企业微信机器人已配置回调地址")
    print("3. 修改 WECOM_WEBHOOK_KEY 为你的机器人 Key")
    print("=" * 50)

    app.run(host="0.0.0.0", port=5000, debug=False)
