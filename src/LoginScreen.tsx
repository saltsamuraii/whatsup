import { useState, type FormEvent } from 'react'
import { enableIncomingNotifications, getStateInstance } from './api'
import { demoAuth } from './demo'
import { normalizeApiUrl } from './storage'
import type { Auth } from './types'
import { ChatIcon, errorMessage } from './shared'

export function LoginScreen({ onLogin }: { onLogin: (auth: Auth) => void }) {
  const [idInstance, setIdInstance] = useState('')
  const [apiTokenInstance, setApiTokenInstance] = useState('')
  const [apiUrl, setApiUrl] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    const nextAuth = {
      idInstance: idInstance.trim(),
      apiTokenInstance: apiTokenInstance.trim(),
      apiUrl: normalizeApiUrl(apiUrl),
    }

    if (!nextAuth.idInstance || !nextAuth.apiTokenInstance || !apiUrl.trim()) {
      setError('Введите адрес API, ID инстанса и ключ доступа из личного кабинета.')
      return
    }

    setPending(true)
    try {
      const state = await getStateInstance(nextAuth)
      if (state?.stateInstance !== 'authorized') {
        throw new Error(
          'Инстанс не авторизован. Подтвердите вход в MAX по QR-коду в мобильном приложении.',
        )
      }
      await enableIncomingNotifications(nextAuth)
      onLogin(nextAuth)
    } catch (error) {
      setError(errorMessage(error, 'Не удалось подключиться. Проверьте параметры доступа.'))
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="login">
      <form className="login-card" onSubmit={handleSubmit}>
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <ChatIcon />
          </span>
          <div>
            <h1>Чат</h1>
            <p>Подключение аккаунта MAX</p>
          </div>
        </div>

        <p className="login-help">
          В личном кабинете откройте нужный инстанс и раздел «Параметры доступа». Скопируйте
          оттуда адрес API, ID инстанса и ключ доступа в поля ниже. Подробная{' '}
          <a href="https://green-api.com/v3/docs/before-start/#parameters" target="_blank" rel="noreferrer">
            инструкция по получению параметров
          </a>
          .
        </p>
        <p className="login-help">
          Сначала авторизуйте инстанс: отключите пароль входа в MAX, получите QR-код инстанса
          в личном кабинете и отсканируйте его в MAX: «Профиль» → «Устройства» → «Войти по QR-коду».
          Пароль MAX в приложение вводить не нужно.
        </p>

        <label>
          ID инстанса
          <input
            value={idInstance}
            onChange={(event) => setIdInstance(event.target.value)}
            autoComplete="username"
            inputMode="numeric"
            required
          />
        </label>

        <label>
          Ключ доступа
          <input
            type="password"
            value={apiTokenInstance}
            onChange={(event) => setApiTokenInstance(event.target.value)}
            autoComplete="current-password"
            required
          />
        </label>

        <label>
          Адрес API
          <input
            type="url"
            value={apiUrl}
            onChange={(event) => setApiUrl(event.target.value)}
            inputMode="url"
            spellCheck="false"
            required
          />
        </label>

        {error ? <p className="form-error">{error}</p> : null}

        <button type="submit" disabled={pending}>
          {pending ? 'Подключение…' : 'Войти'}
        </button>
        <button type="button" className="ghost" disabled={pending} onClick={() => onLogin(demoAuth())}>
          Войти в демо-режиме
        </button>
      </form>
    </main>
  )
}
