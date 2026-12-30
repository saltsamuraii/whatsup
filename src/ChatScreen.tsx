import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type SetStateAction,
} from 'react'
import { checkAccount, sendMessage } from './api'
import { formatPhone, isValidPhone, normalizePhone } from './phone'
import type { Auth, Chat, ChatMessage } from './types'
import { ChatIcon, errorMessage } from './shared'
import { useNotifications } from './useNotifications'

export function ChatScreen({
  auth,
  chats,
  setChats,
  activeChatId,
  setActiveChatId,
  onLogout,
}: {
  auth: Auth
  chats: Chat[]
  setChats: Dispatch<SetStateAction<Chat[]>>
  activeChatId: string | null
  setActiveChatId: Dispatch<SetStateAction<string | null>>
  onLogout: () => void
}) {
  const status = useNotifications(auth, setChats)
  const activeChat = chats.find((chat) => chat.chatId === activeChatId) ?? null

  return (
    <div className="app">
      <aside className={activeChat ? 'sidebar hidden-on-narrow' : 'sidebar'}>
        <header className="sidebar-header">
          <strong>{auth.demo ? 'Чаты · Демо' : 'Чаты'}</strong>
          <button type="button" className="ghost" onClick={onLogout}>
            {import.meta.env.MODE === 'pages' ? 'Сбросить демо' : 'Выйти'}
          </button>
        </header>
        <p className="status">{status}</p>
        <NewChatForm
          auth={auth}
          chats={chats}
          onOpen={(chatId) => setActiveChatId(chatId)}
          onCreate={(chat) => {
            setChats((current) => [chat, ...current.filter((item) => item.chatId !== chat.chatId)])
            setActiveChatId(chat.chatId)
          }}
        />
        <ChatList
          chats={chats}
          activeChatId={activeChatId}
          onSelect={setActiveChatId}
        />
      </aside>

      <section className={!activeChat ? 'conversation hidden-on-narrow' : 'conversation'}>
        {activeChat ? (
          <Conversation
            auth={auth}
            chat={activeChat}
            onBack={() => setActiveChatId(null)}
            onSent={(message) => {
              setChats((current) =>
                current.map((chat) =>
                  chat.chatId === activeChat.chatId
                    ? { ...chat, messages: [...chat.messages, message] }
                    : chat,
                ),
              )
            }}
          />
        ) : (
          <div className="empty">
            <span className="brand-mark large" aria-hidden="true">
              <ChatIcon />
            </span>
            <p>Выберите чат или начните новый по номеру телефона</p>
          </div>
        )}
      </section>
    </div>
  )
}

function NewChatForm({ auth, chats, onCreate, onOpen }: {
  auth: Auth
  chats: Chat[]
  onCreate: (chat: Chat) => void
  onOpen: (chatId: string) => void
}) {
  const [phone, setPhone] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const digits = normalizePhone(phone)
    if (!isValidPhone(digits)) {
      setError('Введите номер в международном формате, например 79001234567.')
      return
    }

    const existing = chats.find((chat) => chat.phone === digits)
    if (existing) {
      setPhone('')
      onOpen(existing.chatId)
      return
    }

    setPending(true)
    try {
      const account = await checkAccount(auth, digits)
      if (!account.exist || !account.chatId) {
        setError('На этом номере не найден аккаунт MAX.')
        return
      }

      onCreate({
        chatId: account.chatId,
        phone: digits,
        name: formatPhone(digits),
        messages: [],
      })
      setPhone('')
    } catch (error) {
      setError(errorMessage(error, 'Не удалось проверить номер. Попробуйте ещё раз.'))
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="new-chat" onSubmit={handleSubmit}>
      <input
        value={phone}
        onChange={(event) => setPhone(event.target.value)}
        placeholder="Номер телефона"
        aria-label="Номер телефона"
        inputMode="tel"
      />
      <button type="submit" disabled={pending}>{pending ? 'Проверка…' : 'Чат'}</button>
      {error ? <p className="form-error">{error}</p> : null}
    </form>
  )
}

function ChatList({ chats, activeChatId, onSelect }: {
  chats: Chat[]
  activeChatId: string | null
  onSelect: (chatId: string) => void
}) {
  if (!chats.length) {
    return <p className="muted list-empty">Чатов пока нет</p>
  }

  return (
    <ul className="chat-list">
      {chats.map((chat) => {
        const last = chat.messages[chat.messages.length - 1]
        return (
          <li key={chat.chatId}>
            <button
              type="button"
              className={chat.chatId === activeChatId ? 'chat-item active' : 'chat-item'}
              onClick={() => onSelect(chat.chatId)}
            >
              <span className="avatar">{initials(chat)}</span>
              <span className="chat-item-body">
                <span className="chat-item-top">
                  <strong>{displayName(chat)}</strong>
                  {last ? <time>{formatTime(last.time)}</time> : null}
                </span>
                <span className="preview">{last ? last.text : 'Нет сообщений'}</span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

function Conversation({ auth, chat, onBack, onSent }: {
  auth: Auth
  chat: Chat
  onBack: () => void
  onSent: (message: ChatMessage) => void
}) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' })
  }, [chat.messages.length, chat.chatId])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const message = text.trim()
    if (!message || pending) return
    if (message.length > 4000) {
      setError('Сообщение длиннее 4000 символов.')
      return
    }

    setPending(true)
    setError('')
    try {
      const result = await sendMessage(auth, chat.chatId, message)
      onSent({
        id: String(result?.idMessage || crypto.randomUUID()),
        text: message,
        direction: 'out',
        time: Date.now(),
      })
      setText('')
    } catch (error) {
      setError(errorMessage(error, 'Не удалось отправить сообщение.'))
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <header className="conversation-header">
        <button type="button" className="ghost back" onClick={onBack}>
          Назад
        </button>
        <span className="avatar">{initials(chat)}</span>
        <div>
          <strong>{displayName(chat)}</strong>
          <p>{chat.phone ? formatPhone(chat.phone) : `id ${chat.chatId}`}</p>
        </div>
      </header>

      <div className="messages">
        {chat.messages.map((message) => (
          <article key={message.id} className={`bubble ${message.direction}`}>
            <p>{message.text}</p>
            <time>{formatTime(message.time)}</time>
          </article>
        ))}
        <div ref={bottomRef} />
      </div>

      <form className="composer" onSubmit={handleSubmit}>
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Сообщение"
          aria-label="Текст сообщения"
          maxLength={4000}
        />
        <button type="submit" className="send" disabled={pending || !text.trim()} aria-label="Отправить">
          {pending ? '…' : <SendIcon />}
        </button>
        {error ? <p className="form-error">{error}</p> : null}
      </form>
    </>
  )
}

function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
      <path d="M3.2 11.2 20.4 3.6c.7-.3 1.4.4 1.1 1.1l-7.6 17.2c-.3.8-1.5.7-1.7-.1l-2-6.2-6.2-2c-.8-.2-.9-1.4-.1-1.7Z" />
    </svg>
  )
}

function displayName(chat: Chat) {
  if (chat.name && chat.name !== chat.phone) return chat.name
  return chat.phone ? formatPhone(chat.phone) : chat.chatId
}

function initials(chat: Chat) {
  const source = displayName(chat).replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  const parts = source.split(/\s+/).filter(Boolean)
  if (!parts.length) return '•'
  return parts
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

function formatTime(value: number) {
  return new Intl.DateTimeFormat('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}
