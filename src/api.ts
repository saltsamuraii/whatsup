import type {
  Auth,
  Chat,
  ChatMessage,
  CheckAccountResult,
  IncomingNotification,
  InstanceState,
  MessageNotificationBody,
  SendMessageResult,
} from './types'

type RequestOptions = {
  method?: string
  body?: unknown
  signal?: AbortSignal
}

function instanceUrl(auth: Auth, method: string): string {
  const id = encodeURIComponent(auth.idInstance)
  const token = encodeURIComponent(auth.apiTokenInstance)
  return `${auth.apiUrl}/waInstance${id}/${method}/${token}`
}

async function request<T = unknown>(url: string, { method = 'GET', body, signal }: RequestOptions = {}): Promise<T> {
  const response = await fetch(url, {
    method,
    signal,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })

  const text = await response.text()
  let data: unknown = null
  if (text) {
    try {
      data = JSON.parse(text) as unknown
    } catch {
      data = text
    }
  }

  if (!response.ok) {
    const details = typeof data === 'object' && data !== null
      ? data as Record<string, unknown>
      : {}
    const detail = details.message ?? details.reason ?? details.error
    const raw = typeof data === 'string' ? data : typeof detail === 'string' ? detail : ''
    const looksLikeHtml = raw.includes('<html')
    const message =
      raw && !looksLikeHtml
        ? raw
        : response.status === 401 || response.status === 403
          ? 'Сервер отклонил параметры доступа. Проверьте ID инстанса, ключ и адрес API.'
          : `Ошибка API: ${response.status}`
    throw new Error(message)
  }

  return data as T
}

export function getStateInstance(auth: Auth, signal?: AbortSignal): Promise<InstanceState> {
  return request<InstanceState>(instanceUrl(auth, 'getStateInstance'), { signal })
}

export function enableIncomingNotifications(auth: Auth, signal?: AbortSignal): Promise<unknown> {
  return request(instanceUrl(auth, 'setSettings'), {
    method: 'POST',
    signal,
    body: {
      webhookUrl: '',
      incomingWebhook: 'yes',
      outgoingWebhook: 'no',
      stateWebhook: 'no',
    },
  })
}

export function sendMessage(auth: Auth, chatId: string, message: string): Promise<SendMessageResult> {
  if (auth.demo) return Promise.resolve(auth.demo.send(chatId, message))
  return request<SendMessageResult>(instanceUrl(auth, 'sendMessage'), {
    method: 'POST',
    body: { chatId, message },
  })
}

export function checkAccount(auth: Auth, phoneNumber: string): Promise<CheckAccountResult> {
  if (auth.demo) return Promise.resolve({ exist: true, chatId: phoneNumber + '@c.us' })
  return request<CheckAccountResult>(instanceUrl(auth, 'checkAccount'), {
    method: 'POST',
    body: { phoneNumber: Number(phoneNumber) },
  })
}

export function receiveNotification(
  auth: Auth,
  { signal, timeout = 20 }: { signal?: AbortSignal; timeout?: number } = {},
): Promise<IncomingNotification | null> {
  const seconds = Math.min(60, Math.max(5, timeout))
  if (auth.demo) return auth.demo.receive(seconds, signal)
  return request<IncomingNotification | null>(
    `${instanceUrl(auth, 'receiveNotification')}?receiveTimeout=${seconds}`,
    { signal },
  )
}

export function deleteNotification(auth: Auth, receiptId: string | number, signal?: AbortSignal): Promise<unknown> {
  if (auth.demo) return Promise.resolve(auth.demo.delete(receiptId))
  return request(`${instanceUrl(auth, 'deleteNotification')}/${receiptId}`, {
    method: 'DELETE',
    signal,
  })
}

export function textFromNotification(body?: MessageNotificationBody | null): string | null {
  const messageData = body?.messageData
  if (!messageData) return null

  if (messageData.typeMessage === 'textMessage') {
    return messageData.textMessageData?.textMessage ?? null
  }

  if (
    messageData.typeMessage === 'extendedTextMessage' ||
    messageData.typeMessage === 'quotedMessage'
  ) {
    return messageData.extendedTextMessageData?.text ?? null
  }

  return null
}

export function applyNotification(chats: Chat[], body?: MessageNotificationBody | null): Chat[] {
  const text = textFromNotification(body)
  if (!body || !text) return chats

  let direction: ChatMessage['direction'] | null = null
  if (body.typeWebhook === 'incomingMessageReceived') direction = 'in'
  else if (
    body.typeWebhook === 'outgoingMessageReceived' ||
    body.typeWebhook === 'outgoingAPIMessageReceived'
  ) {
    direction = 'out'
  } else {
    return chats
  }

  const sender = body?.senderData || {}
  const chatId = sender.chatId ? String(sender.chatId) : ''
  if (!chatId) return chats

  const phoneFromId = digitsFromChatId(chatId)
  const phone =
    sender.senderPhoneNumber && Number(sender.senderPhoneNumber) !== 0
      ? String(sender.senderPhoneNumber)
      : phoneFromId
  const title = sender.chatName || sender.senderContactName || sender.senderName || ''
  const message = {
    id: String(body.idMessage || crypto.randomUUID()),
    text: String(text),
    direction,
    time: body.timestamp ? body.timestamp * 1000 : Date.now(),
  }

  const index = chats.findIndex((chat) => {
    if (chat.chatId === chatId) return true
    if (phone && (chat.phone === phone || digitsFromChatId(chat.chatId) === phone)) return true
    return false
  })

  if (index === -1) {
    return [
      {
        chatId,
        phone,
        name: title || phone || chatId,
        messages: [message],
      },
      ...chats,
    ]
  }

  const chat = chats[index]
  const already = chat.messages.some((item) => item.id === message.id)
  const nextName = chat.name && chat.name !== chat.phone ? chat.name : title || chat.name
  if (already && nextName === chat.name && chat.chatId === chatId) return chats

  const nextChat = {
    ...chat,
    phone: chat.phone || phone,
    name: nextName,
    messages: already ? chat.messages : [...chat.messages, message],
  }

  return [nextChat, ...chats.filter((_, itemIndex) => itemIndex !== index)]
}

function digitsFromChatId(chatId: string): string {
  const match = String(chatId).match(/^(\d+)@c\.us$/i)
  return match?.[1] || ''
}
