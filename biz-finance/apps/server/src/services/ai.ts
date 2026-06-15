// AI 服务 - 封装小米 MiMo 大模型 API（Anthropic 兼容格式）

const MIMO_API_URL = process.env.MIMO_API_URL || 'https://token-plan-cn.xiaomimimo.com/anthropic';
const MIMO_API_KEY = process.env.MIMO_API_KEY || '';
const MIMO_MODEL = process.env.MIMO_MODEL || 'mimo-v2.5-pro';

interface Message {
  role: 'user' | 'assistant';
  content: string | Array<{ type: string; [key: string]: any }>;
}

interface ChatOptions {
  messages: Message[];
  system?: string;
  maxTokens?: number;
  temperature?: number;
}

// 调用 MiMo API（Anthropic Messages 格式）
export async function chatWithAI(options: ChatOptions): Promise<string> {
  if (!MIMO_API_KEY) {
    throw new Error('MIMO_API_KEY 环境变量未设置');
  }

  const { messages, system, maxTokens = 4096, temperature = 0.7 } = options;

  const body: any = {
    model: MIMO_MODEL,
    max_tokens: maxTokens,
    temperature,
    messages,
  };

  if (system) {
    body.system = system;
  }

  const response = await fetch(`${MIMO_API_URL}/v1/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': MIMO_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`AI API 调用失败: ${response.status} - ${errorText}`);
  }

  const data = await response.json() as any;

  // 提取文本内容
  const textBlock = data.content?.find((c: any) => c.type === 'text');
  return textBlock?.text || '';
}

// 图片识别（多模态）
export async function analyzeImage(base64Image: string, prompt: string): Promise<string> {
  if (!MIMO_API_KEY) {
    throw new Error('MIMO_API_KEY 环境变量未设置');
  }

  const response = await fetch(`${MIMO_API_URL}/v1/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': MIMO_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MIMO_MODEL,
      max_tokens: 4096,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: 'image/jpeg',
                data: base64Image,
              },
            },
            {
              type: 'text',
              text: prompt,
            },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`AI API 调用失败: ${response.status} - ${errorText}`);
  }

  const data = await response.json() as any;
  const textBlock = data.content?.find((c: any) => c.type === 'text');
  return textBlock?.text || '';
}
