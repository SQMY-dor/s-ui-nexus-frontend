import axios, { type AxiosRequestConfig } from 'axios'
import { push } from 'notivue'
import { i18n } from '@/locales'
import router, { stopDataPolling } from '@/router'
import { api } from './api'
import { errorToMsg, isInvalidLogin, normalizeResponse, type Msg } from './response'

export { type Msg } from './response'

function isCanceledError(error: unknown, signal?: AxiosRequestConfig['signal']): boolean {
  if (signal?.aborted || axios.isCancel(error)) {
    return true
  }
  if (error !== null && typeof error === 'object') {
    const candidate = error as { name?: unknown; code?: unknown }
    if (
      candidate.name === 'AbortError' ||
      candidate.name === 'CanceledError' ||
      candidate.code === 'ERR_CANCELED'
    ) {
      return true
    }
  }
  return false
}

function handleMsg(msg: Msg): void {
  if (msg.warning) {
    push.warning({ message: i18n.global.t('feedback.' + msg.warning) })
  }
  if (msg.msg) {
    if (isInvalidLogin(msg)) {
      void handleInvalidLogin()
      return
    }
    if (msg.success) {
      push.success({
        message: i18n.global.t('success') + ': ' + i18n.global.t('actions.' + msg.msg),
      })
    } else {
      push.error({
        title: i18n.global.t('failed'),
        message: msg.msg,
      })
    }
  }
}

let invalidLoginPending = false

/**
 * Runs once per expired session (the panel polls several endpoints at a time),
 * displays the invalid-login toast, stops background polling, and redirects to `/login`.
 */
export const handleInvalidLogin = async (): Promise<void> => {
  if (invalidLoginPending) {
    return
  }
  invalidLoginPending = true
  try {
    push.error({
      title: i18n.global.t('invalidLogin'),
    })
    stopDataPolling(true)
    if (router.currentRoute.value.path === '/login') {
      return
    }
    try {
      await api.post('api/logout', {})
    } catch {
      // The session is already gone; go to the login page even if logout fails.
    }
    await router.replace('/login')
  } finally {
    invalidLoginPending = false
  }
}

/**
 * Stops polling, calls POST `api/logout`, clears session state, and navigates to `/login`.
 */
export const logout = async (): Promise<void> => {
  stopDataPolling()
  const response = await HttpUtils.post('api/logout', {})
  if (response.success) {
    stopDataPolling(true)
    await router.replace('/login')
  }
}

/**
 * High-level panel HTTP client that normalizes responses, triggers toast notifications,
 * and handles expired sessions automatically. Supports `AxiosRequestConfig` (including `signal`).
 */
export const HttpUtils = {
  async get<T = unknown>(
    url: string,
    data: object = {},
    options: AxiosRequestConfig = {},
  ): Promise<Msg<T>> {
    let msg: Msg
    try {
      const resp = await api.get(url, { params: data, ...options })
      msg = normalizeResponse(resp.data)
    } catch (e: unknown) {
      if (isCanceledError(e, options.signal)) {
        return { success: false, msg: '', obj: null }
      }
      msg = errorToMsg(e)
    }
    handleMsg(msg)
    return msg as Msg<T>
  },

  async post<T = unknown>(
    url: string,
    data: unknown = null,
    options?: AxiosRequestConfig,
  ): Promise<Msg<T>> {
    let msg: Msg
    try {
      const resp = await api.post(url, data, options)
      msg = normalizeResponse(resp.data)
    } catch (e: unknown) {
      if (isCanceledError(e, options?.signal)) {
        return { success: false, msg: '', obj: null }
      }
      msg = errorToMsg(e)
    }
    handleMsg(msg)
    return msg as Msg<T>
  },
}
