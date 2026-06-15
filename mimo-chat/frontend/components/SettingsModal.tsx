'use client'

import { useChatStore } from '@/lib/store'
import { X, RotateCcw } from 'lucide-react'

export function SettingsModal() {
  const { settings, isSettingsOpen, toggleSettings, setSettings } = useChatStore()

  if (!isSettingsOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-lg mx-4 bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-800">
        {/* 标题 */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-800">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">设置</h2>
          <button
            onClick={toggleSettings}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 内容 */}
        <div className="px-6 py-4 space-y-5 max-h-[70vh] overflow-y-auto">
          {/* API 地址 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              API 地址
            </label>
            <input
              type="text"
              value={settings.apiUrl}
              onChange={(e) => setSettings({ apiUrl: e.target.value })}
              placeholder="http://localhost:8000"
              className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-shadow"
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              兼容 OpenAI API 格式的后端地址
            </p>
          </div>

          {/* API 密钥 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              API 密钥
            </label>
            <input
              type="password"
              value={settings.apiKey}
              onChange={(e) => setSettings({ apiKey: e.target.value })}
              placeholder="可选"
              className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-shadow"
            />
          </div>

          {/* 模型 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              模型名称
            </label>
            <input
              type="text"
              value={settings.model}
              onChange={(e) => setSettings({ model: e.target.value })}
              placeholder="MiMo-7B-RL-0530"
              className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-shadow"
            />
          </div>

          {/* 系统提示词 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              系统提示词
            </label>
            <textarea
              value={settings.systemPrompt}
              onChange={(e) => setSettings({ systemPrompt: e.target.value })}
              rows={4}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-shadow resize-none"
            />
          </div>

          {/* 温度 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              温度 (Temperature): {settings.temperature}
            </label>
            <input
              type="range"
              min="0"
              max="2"
              step="0.1"
              value={settings.temperature}
              onChange={(e) => setSettings({ temperature: parseFloat(e.target.value) })}
              className="w-full accent-primary-600"
            />
            <div className="flex justify-between text-xs text-gray-500">
              <span>精确</span>
              <span>随机</span>
            </div>
          </div>

          {/* 最大 Token */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              最大输出长度
            </label>
            <input
              type="number"
              value={settings.maxTokens}
              onChange={(e) => setSettings({ maxTokens: parseInt(e.target.value) || 2048 })}
              min={64}
              max={8192}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-shadow"
            />
          </div>
        </div>

        {/* 底部 */}
        <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-800 flex justify-between">
          <button
            onClick={() => {
              setSettings({
                apiUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
                apiKey: '',
                systemPrompt: process.env.NEXT_PUBLIC_DEFAULT_SYSTEM_PROMPT || '你是 MiMo，一个由小米开发的 AI 助手。',
                model: 'MiMo-7B-RL-0530',
                temperature: 0.6,
                maxTokens: 2048,
              })
            }}
            className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            恢复默认
          </button>
          <button
            onClick={toggleSettings}
            className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-xl hover:bg-primary-700 transition-colors"
          >
            完成
          </button>
        </div>
      </div>
    </div>
  )
}
