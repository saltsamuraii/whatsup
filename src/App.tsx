/// <reference types="vite/client" />
import { useEffect, useState } from 'react'
import { demoAuth } from './demo'
import { ChatScreen } from './ChatScreen'
import { LoginScreen } from './LoginScreen'
import { clearAuth, loadAuth, loadChats, saveAuth, saveChats } from './storage'
import type { Auth, Chat } from './types'
import './App.css'

const pages = import.meta.env.MODE === 'pages'
const bot: Chat = { chatId: '70000000000@c.us', phone: '70000000000', name: 'Демо-бот', messages: [] }

export default function App() {
  const [auth, setAuth] = useState<Auth | null>(() => pages ? demoAuth() : loadAuth())
  const [chats, setChats] = useState(() => pages ? [bot] : auth ? loadChats(auth.idInstance) : [])
  const [activeChatId, setActiveChatId] = useState<string | null>(pages ? bot.chatId : null)

  useEffect(() => {
    if (!auth || auth.demo) return
    saveChats(auth.idInstance, chats)
  }, [auth, chats])

  function handleLogin(nextAuth: Auth) {
    setAuth(nextAuth)
    if (nextAuth.demo) {
      setChats([bot])
      setActiveChatId(bot.chatId)
      return
    }
    setChats(loadChats(nextAuth.idInstance))
    setActiveChatId(null)
    saveAuth(nextAuth)
  }

  function handleLogout() {
    if (pages) {
      window.location.reload()
      return
    }
    clearAuth()
    setAuth(null)
    setChats([])
    setActiveChatId(null)
  }

  if (!auth) {
    return pages ? null : <LoginScreen onLogin={handleLogin} />
  }

  return (
    <ChatScreen
      auth={auth}
      chats={chats}
      setChats={setChats}
      activeChatId={activeChatId}
      setActiveChatId={setActiveChatId}
      onLogout={handleLogout}
    />
  )
}
