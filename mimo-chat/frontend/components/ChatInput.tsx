'use client'

import { useState, useRef, useEffect, KeyboardEvent } from 'react'
import { useChatStore, Message } from '@/lib/store'
import { streamChatCompletion } from '@/lib/api'
import { Send, Square } from 'lucide-react'

export function ChatInput() {
  const [input, setInput] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  const {
    conversations,
    currentConversationId,
    settings,
    isGenerating,
    addMessage,
    updateLastMessage,
    setIsGenerating,
    createConversation,
  } = useChatStore()

  const currentConversation = conversations.find(c => c.id === currentConversationId)

  // 自动调整输入框高度
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + 'px'
    }
  }, [input])

  const handleSubmit = async () => {
    if (!input.trim() || isGenerating) return

    let conversationId = currentConversationId

    // 如果没有当前会话，创建一个
    if (!conversationId) {
      conversationId = createConversation()
    }

    const userMessage: Message = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2),
      role: 'user',
      content: input.trim(),
      timestamp: Date.now(),
    }

    addMessage(conversationId, userMessage)
    setInput('')

    // 创建助手消息占位
    const assistantMessage: Message = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2),
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
    }

    addMessage(conversationId, assistantMessage)
    setIsGenerating(true)

    try {
      const messages = currentConversation?.messages || []
      const stream = streamChatCompletion(
        settings.apiUrl,
        settings.apiKey,
        settings.model,
        [...messages, userMessage],
        settings.systemPrompt,
        settings.temperature,
        settings.maxTokens,
      )

      let fullContent = ''
      for await (const chunk of stream) {
        fullContent += chunk
        updateLastMessage(conversationId!, fullContent)
      }
    } catch (error: any) {
      const errorMessage = error.message || '请求失败，请检查 API 设置'
      updateLastMessage(conversationId!, `⚠️ ${errorMessage}`)
    } finally {
      setIsGenerating(false)
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const handleStop = () => {
    abortControllerRef.current?.abort()
    setIsGenerating(false)
  }

  return (
    <div className="border-t border-gray-200 dark:border-gray-800 p-4">
      <div className="max-w-3xl mx-auto">
        <div className="relative flex items-end gap-2 bg-gray-50 dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 focus-within:border-primary-500 dark:focus-within:border-primary-400 transition-colors">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入消息...（Enter 发送，Shift+Enter 换行）"
            rows={1}
            className="flex-1 bg-transparent px-4 py-3 resize-none outline-none text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 max-h-[200px]"
            disabled={isGenerating}
          />

          <div className="p-2">
            {isGenerating ? (
              <button
                onClick={handleStop}
                className="p-2 rounded-xl bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
              >
                <Square className="w-5 h-5" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={!input.trim()}
                className="p-2 rounded-xl bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Send className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        <p className="mt-2 text-xs text-center text-gray-400 dark:text-gray-500">
          MIMO Chat · 基于小米 MiMo 大模型
        </p>
      </div>
    </div>
  )
}
