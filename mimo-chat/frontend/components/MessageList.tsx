'use client'

import { useEffect, useRef } from 'react'
import { Message } from '@/lib/store'
import { MessageBubble } from './MessageBubble'
import { Bot } from 'lucide-react'

interface MessageListProps {
  messages: Message[]
  isGenerating: boolean
}

export function MessageList({ messages, isGenerating }: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
            <Bot className="w-8 h-8 text-primary-600 dark:text-primary-400" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
            MIMO Chat
          </h2>
          <p className="text-gray-500 dark:text-gray-400">
            基于小米 MiMo 大模型的智能助手，支持代码生成、数学推理、创意写作等多种任务。
          </p>
          <div className="mt-8 grid grid-cols-2 gap-3 text-sm">
            {[
              '写一个快速排序算法',
              '解释量子计算的基本原理',
              '帮我写一封工作邮件',
              '用 Python 爬取网页数据',
            ].map((suggestion, i) => (
              <div
                key={i}
                className="p-3 rounded-xl border border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors cursor-default"
              >
                {suggestion}
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto px-4 py-6">
        {messages.map((message, index) => (
          <MessageBubble key={message.id} message={message} isLast={index === messages.length - 1} />
        ))}
        {isGenerating && messages[messages.length - 1]?.role === 'user' && (
          <div className="flex gap-3 mb-6 animate-fade-in">
            <div className="w-8 h-8 rounded-lg bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center flex-shrink-0">
              <Bot className="w-4 h-4 text-primary-600 dark:text-primary-400" />
            </div>
            <div className="flex-1 pt-1">
              <div className="flex gap-1">
                <span className="w-2 h-2 rounded-full bg-gray-400 animate-pulse-slow" />
                <span className="w-2 h-2 rounded-full bg-gray-400 animate-pulse-slow" style={{ animationDelay: '0.2s' }} />
                <span className="w-2 h-2 rounded-full bg-gray-400 animate-pulse-slow" style={{ animationDelay: '0.4s' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  )
}
