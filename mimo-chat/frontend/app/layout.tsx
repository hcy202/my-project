import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'MIMO Chat',
  description: '基于小米 MiMo 大模型的开源聊天界面',
  icons: {
    icon: '/favicon.ico',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className="antialiased">{children}</body>
    </html>
  )
}
