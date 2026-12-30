import type { Auth, Chat, ChatMessage } from './types'

const AUTH_KEY = 'max-chat-auth'
export const DEFAULT_API_URL = 'https://api.green-api.com'

export function loadAuth(): Auth | null {
  try {
    const raw = localStorage.getItem(AUTH_KEY)
    if (!raw) return null
    const data: unknown = JSON.parse(raw)
    if (!isRecord(data) || !data.idInstance || !data.apiTokenInstance) return null
    return {
      idInstance: String(data.idInstance).trim(),
      apiTokenInstance: String(data.apiTokenInstance).trim(),
      apiUrl: normalizeApiUrl(data.apiUrl),
    }
  } catch {
    return null
  }
}

export function saveAuth(auth: Auth): void {
  localStorage.setItem(AUTH_KEY, JSON.stringify(auth))
}

export function clearAuth(): void {
  localStorage.removeItem(AUTH_KEY)
}

export function loadChats(idInstance: string): Chat[] {
  try {
    const raw = localStorage.getItem(chatKey(idInstance))
    const chats: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(chats) ? chats.filter(isChat) : []
  } catch {
    return []
  }
}

export function saveChats(idInstance: string, chats: Chat[]): void {
  localStorage.setItem(chatKey(idInstance), JSON.stringify(chats))
}

function chatKey(idInstance: string): string {
  return `max-chats-${idInstance}`
}

export function normalizeApiUrl(value: unknown): string {
  const url = String(value || DEFAULT_API_URL).trim().replace(/\/+$/, '')
  return url || DEFAULT_API_URL
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isChat(value: unknown): value is Chat {
  if (!isRecord(value)) return false
  return typeof value.chatId === 'string'
    && typeof value.phone === 'string'
    && typeof value.name === 'string'
    && Array.isArray(value.messages)
    && value.messages.every(isChatMessage)
}

function isChatMessage(value: unknown): value is ChatMessage {
  if (!isRecord(value)) return false
  return typeof value.id === 'string'
    && typeof value.text === 'string'
    && (value.direction === 'in' || value.direction === 'out')
    && typeof value.time === 'number'
}
