import { useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import { applyNotification, deleteNotification, receiveNotification } from './api'
import { errorMessage } from './shared'
import type { Auth, Chat } from './types'

export function useNotifications(auth: Auth, setChats: Dispatch<SetStateAction<Chat[]>>) {
  const [status, setStatus] = useState('Ожидание сообщений')

  useEffect(() => {
    const controller = new AbortController()
    let stopped = false

    async function poll() {
      while (!stopped) {
        try {
          const notification = await receiveNotification(auth, {
            signal: controller.signal,
            timeout: 20,
          })

          if (!notification?.receiptId) {
            await sleep(1000, controller.signal)
            continue
          }

          setChats((current) => applyNotification(current, notification.body))
          setStatus('Ожидание сообщений')

          try {
            await deleteNotification(auth, notification.receiptId, controller.signal)
          } catch (err) {
            if (isAbortError(err)) return
            setStatus('Не удалось подтвердить получение уведомления')
            await sleep(2000, controller.signal)
          }
        } catch (err) {
          if (isAbortError(err) || stopped) return
          setStatus(errorMessage(err, 'Нет связи с сервером API'))
          await sleep(3000, controller.signal)
        }
      }
    }

    poll()
    return () => {
      stopped = true
      controller.abort()
    }
  }, [auth, setChats])

  return status
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        const error = new Error('aborted')
        error.name = 'AbortError'
        reject(error)
      },
      { once: true },
    )
  })
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError'
}
