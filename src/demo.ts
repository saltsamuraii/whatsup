import type { Auth, IncomingNotification } from './types'

export class DemoQueue {
  private items: IncomingNotification[] = []
  private events = new EventTarget()
  private sequence = 0

  send(chatId: string, message: string) {
    const receiptId = ++this.sequence
    setTimeout(() => {
      this.items.push({
        receiptId,
        body: {
          typeWebhook: 'incomingMessageReceived',
          idMessage: crypto.randomUUID(),
          timestamp: Math.floor(Date.now() / 1000),
          senderData: { chatId },
          messageData: {
            typeMessage: 'textMessage',
            textMessageData: { textMessage: 'Получил ваше сообщение «' + message + '» 👋' },
          },
        },
      })
      this.events.dispatchEvent(new Event('ready'))
    }, 1500)
    return { idMessage: crypto.randomUUID() }
  }

  async receive(seconds: number, signal?: AbortSignal) {
    signal?.throwIfAborted()
    if (!this.items.length) {
      await new Promise<void>((resolve) => {
        const finish = () => {
          clearTimeout(timer)
          this.events.removeEventListener('ready', finish)
          signal?.removeEventListener('abort', finish)
          resolve()
        }
        const timer = setTimeout(finish, seconds * 1000)
        this.events.addEventListener('ready', finish)
        signal?.addEventListener('abort', finish)
      })
    }
    signal?.throwIfAborted()
    return this.items[0] ?? null
  }

  delete(id: string | number) {
    const result = this.items[0]?.receiptId === id
    if (result) this.items.shift()
    return { result }
  }
}

export function demoAuth(): Auth {
  return { idInstance: 'demo', apiTokenInstance: '', apiUrl: '', demo: new DemoQueue() }
}
