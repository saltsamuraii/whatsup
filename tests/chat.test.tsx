// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, test, vi } from 'vitest'
import { ErrorBoundary } from '../src/ErrorBoundary'
import { applyNotification, deleteNotification, receiveNotification, sendMessage } from '../src/api'
import { demoAuth } from '../src/demo'
import { isValidPhone, normalizePhone } from '../src/phone'

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

test('Демо доставляет ответы по порядку и хранит каждый до подтверждения', async () => {
  vi.useFakeTimers()
  const auth = demoAuth()
  const pending = receiveNotification(auth)
  await sendMessage(auth, 'a', 'Привет')
  await sendMessage(auth, 'b', 'Второй')
  await vi.advanceTimersByTimeAsync(1500)
  const first = await pending
  expect(first?.body?.typeWebhook).toBe('incomingMessageReceived')
  expect(await receiveNotification(auth)).toEqual(first)
  const chats = applyNotification([], first?.body)
  expect(chats[0].messages[0]).toMatchObject({ direction: 'in', text: expect.stringContaining('Привет') })
  expect(applyNotification(chats, first?.body)[0].messages).toHaveLength(1)
  await deleteNotification(auth, first!.receiptId!)
  expect((await receiveNotification(auth))?.body?.senderData?.chatId).toBe('b')
})

test('Ожидание уведомления прерывается при выходе', async () => {
  const controller = new AbortController()
  const pending = receiveNotification(demoAuth(), { signal: controller.signal })
  controller.abort()
  await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
})

test('Пустые и служебные уведомления не создают чат', () => {
  expect(applyNotification([], null)).toEqual([])
  expect(applyNotification([], { typeWebhook: 'stateInstanceChanged' })).toEqual([])
})

test('Номер приводится к международному формату', () => {
  expect(normalizePhone('8 (900) 123-45-67')).toBe('79001234567')
  expect(isValidPhone('123')).toBe(false)
})

test('После ошибки рендера можно повторно открыть приложение', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const container = document.createElement('div')
  const root = createRoot(container)
  let broken = true
  function Chat() {
    if (broken) throw new Error('Сбой рендера')
    return <div>Чаты</div>
  }
  try {
    await act(() => root.render(<ErrorBoundary><Chat /></ErrorBoundary>))
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('Не удалось открыть чат')
    broken = false
    await act(() => container.querySelector('button')!.click())
    expect(container.textContent).toBe('Чаты')
  } finally {
    await act(() => root.unmount())
  }
})
