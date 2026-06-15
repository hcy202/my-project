import { create } from 'zustand'

export interface Message {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: number
}

export interface Conversation {
  id: string
  title: string
  messages: Message[]
  createdAt: number
  updatedAt: number
}

interface Settings {
  apiUrl: string
  apiKey: string
  systemPrompt: string
  model: string
  temperature: number
  maxTokens: number
}

interface ChatState {
  // 会话
  conversations: Conversation[]
  currentConversationId: string | null

  // 设置
  settings: Settings
  isSettingsOpen: boolean

  // 主题
  theme: 'light' | 'dark'

  // 生成状态
  isGenerating: boolean

  // Actions
  setCurrentConversation: (id: string) => void
  createConversation: () => string
  deleteConversation: (id: string) => void
  addMessage: (conversationId: string, message: Message) => void
  updateLastMessage: (conversationId: string, content: string) => void
  setSettings: (settings: Partial<Settings>) => void
  toggleSettings: () => void
  toggleTheme: () => void
  setIsGenerating: (isGenerating: boolean) => void
  clearCurrentConversation: () => void
}

const defaultSettings: Settings = {
  apiUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  apiKey: process.env.NEXT_PUBLIC_DEFAULT_API_KEY || '',
  systemPrompt: process.env.NEXT_PUBLIC_DEFAULT_SYSTEM_PROMPT || '你是 MiMo，一个由小米开发的 AI 助手。',
  model: 'MiMo-7B-RL-0530',
  temperature: 0.6,
  maxTokens: 2048,
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2)
}

function generateTitle(messages: Message[]): string {
  const firstUserMessage = messages.find(m => m.role === 'user')
  if (firstUserMessage) {
    const content = firstUserMessage.content
    return content.length > 30 ? content.slice(0, 30) + '...' : content
  }
  return '新对话'
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: [],
  currentConversationId: null,
  settings: defaultSettings,
  isSettingsOpen: false,
  theme: 'dark',
  isGenerating: false,

  setCurrentConversation: (id) => set({ currentConversationId: id }),

  createConversation: () => {
    const id = generateId()
    const conversation: Conversation = {
      id,
      title: '新对话',
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    set(state => ({
      conversations: [conversation, ...state.conversations],
      currentConversationId: id,
    }))
    return id
  },

  deleteConversation: (id) => {
    set(state => {
      const conversations = state.conversations.filter(c => c.id !== id)
      const currentConversationId = state.currentConversationId === id
        ? (conversations[0]?.id || null)
        : state.currentConversationId
      return { conversations, currentConversationId }
    })
  },

  addMessage: (conversationId, message) => {
    set(state => ({
      conversations: state.conversations.map(c => {
        if (c.id === conversationId) {
          const messages = [...c.messages, message]
          return {
            ...c,
            messages,
            title: generateTitle(messages),
            updatedAt: Date.now(),
          }
        }
        return c
      }),
    }))
  },

  updateLastMessage: (conversationId, content) => {
    set(state => ({
      conversations: state.conversations.map(c => {
        if (c.id === conversationId) {
          const messages = [...c.messages]
          if (messages.length > 0) {
            messages[messages.length - 1] = {
              ...messages[messages.length - 1],
              content,
            }
          }
          return { ...c, messages, updatedAt: Date.now() }
        }
        return c
      }),
    }))
  },

  setSettings: (newSettings) => {
    set(state => ({
      settings: { ...state.settings, ...newSettings },
    }))
  },

  toggleSettings: () => set(state => ({ isSettingsOpen: !state.isSettingsOpen })),

  toggleTheme: () => {
    set(state => {
      const newTheme = state.theme === 'dark' ? 'light' : 'dark'
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('dark', newTheme === 'dark')
      }
      return { theme: newTheme }
    })
  },

  setIsGenerating: (isGenerating) => set({ isGenerating }),

  clearCurrentConversation: () => {
    const { currentConversationId } = get()
    if (currentConversationId) {
      set(state => ({
        conversations: state.conversations.map(c => {
          if (c.id === currentConversationId) {
            return { ...c, messages: [], title: '新对话', updatedAt: Date.now() }
          }
          return c
        }),
      }))
    }
  },
}))
