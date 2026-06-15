'use client'

import { useEffect } from 'react'
import { useChatStore } from '@/lib/store'
import { MessageList } from './MessageList'
import { ChatInput } from './ChatInput'
import { Sidebar } from './Sidebar'
import { SettingsModal } from './SettingsModal'
import { ThemeToggle } from './ThemeToggle'
import { Menu, Settings, Plus } from 'lucide-react'
import { useState } from 'react'

export function ChatInterface() {
  const {
    conversations,
    currentConversationId,
    settings,
    theme,
    isGenerating,
    setCurrentConversation,
    createConversation,
    toggleSettings,
    toggleTheme,
  } = useChatStore()

  const [sidebarOpen, setSidebarOpen] = useState(false)

  const currentConversation = conversations.find(c => c.id === currentConversationId)

  useEffect(() => {
    // 初始化主题
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => {
    // 如果没有会话，创建一个
    if (conversations.length === 0) {
      createConversation()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex h-full bg-white dark:bg-gray-950">
      {/* 侧边栏 */}
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* 主区域 */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* 顶栏 */}
        <header className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              {currentConversation?.title || 'MIMO Chat'}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                createConversation()
                setSidebarOpen(false)
              }}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              title="新对话"
            >
              <Plus className="w-5 h-5" />
            </button>
            <ThemeToggle />
            <button
              onClick={toggleSettings}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              title="设置"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* 消息列表 */}
        <MessageList
          messages={currentConversation?.messages || []}
          isGenerating={isGenerating}
        />

        {/* 输入框 */}
        <ChatInput />
      </div>

      {/* 设置弹窗 */}
      <SettingsModal />
    </div>
  )
}
