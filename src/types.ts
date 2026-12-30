export interface Auth {
  demo?: import('./demo').DemoQueue
  idInstance: string
  apiTokenInstance: string
  apiUrl: string
}

export interface ChatMessage {
  id: string
  text: string
  direction: 'in' | 'out'
  time: number
}

export interface Chat {
  chatId: string
  phone: string
  name: string
  messages: ChatMessage[]
}

export interface InstanceState {
  stateInstance?: string
}

export interface SendMessageResult {
  idMessage?: string
}

export interface CheckAccountResult {
  exist: boolean
  chatId: string
  fromCache?: boolean
}

export interface MessageNotificationBody {
  typeWebhook?: string
  timestamp?: number
  idMessage?: string
  senderData?: {
    chatId?: string
    senderPhoneNumber?: string | number
    chatName?: string
    senderContactName?: string
    senderName?: string
  }
  messageData?: {
    typeMessage?: string
    textMessageData?: {
      textMessage?: string | null
    }
    extendedTextMessageData?: {
      text?: string | null
    }
  }
}

export interface IncomingNotification {
  receiptId?: string | number
  body?: MessageNotificationBody | null
}
