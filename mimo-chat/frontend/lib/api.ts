import { Message } from './store'

interface ChatCompletionRequest {
  model: string
  messages: { role: string; content: string }[]
  temperature: number
  max_tokens: number
  stream: boolean
}

export async function* streamChatCompletion(
  apiUrl: string,
  apiKey: string,
  model: string,
  messages: Message[],
  systemPrompt: string,
  temperature: number,
  maxTokens: number,
): AsyncGenerator<string, void, unknown> {
  const formattedMessages = [
    ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
    ...messages.map(m => ({ role: m.role, content: m.content })),
  ]

  const body: ChatCompletionRequest = {
    model,
    messages: formattedMessages,
    temperature,
    max_tokens: maxTokens,
    stream: true,
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  if (apiKey) {
    headers['Authorization'] = `Bearer ${apiKey}`
  }

  const response = await fetch(`${apiUrl}/v1/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`API 错误 (${response.status}): ${error}`)
  }

  const reader = response.body?.getReader()
  if (!reader) throw new Error('无法读取响应流')

  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() || ''

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed || !trimmed.startsWith('data: ')) continue

      const data = trimmed.slice(6)
      if (data === '[DONE]') return

      try {
        const json = JSON.parse(data)
        const content = json.choices?.[0]?.delta?.content
        if (content) {
          yield content
        }
      } catch {
        // 忽略解析错误
      }
    }
  }
}
