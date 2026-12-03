import api from './api'
import { i18n } from '@/locales'
import { handleInvalidLogin } from './httputil'
import { errorToMsg, isInvalidLogin, normalizeResponse } from './response'

const decode = (value: string): ArrayBuffer => {
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(i18n.global.t('security.webauthnFailed'))
  }
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4)
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index)
  return bytes.buffer
}

const encode = (value: ArrayBuffer | null): string | null => {
  if (value == null) return null
  const bytes = new Uint8Array(value)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const publicKeyOptions = (payload: any, registration: boolean): PublicKeyCredentialCreationOptions | PublicKeyCredentialRequestOptions => {
  const source = structuredClone(payload?.publicKey ?? payload?.response ?? payload)
  source.challenge = decode(source.challenge)
  if (registration) {
    source.user.id = decode(source.user.id)
    source.excludeCredentials = (source.excludeCredentials ?? []).map((item: any) => ({ ...item, id: decode(item.id) }))
  } else {
    source.allowCredentials = (source.allowCredentials ?? []).map((item: any) => ({ ...item, id: decode(item.id) }))
  }
  return source
}

const serialize = (credential: PublicKeyCredential): any => {
  const response: any = credential.response
  const result: any = {
    id: credential.id,
    type: credential.type,
    rawId: encode(credential.rawId),
    clientExtensionResults: credential.getClientExtensionResults(),
    authenticatorAttachment: credential.authenticatorAttachment,
    response: {
      clientDataJSON: encode(response.clientDataJSON),
    },
  }
  if (response.attestationObject) {
    result.response.attestationObject = encode(response.attestationObject)
    result.response.transports = typeof response.getTransports === 'function' ? response.getTransports() : []
  } else {
    result.response.authenticatorData = encode(response.authenticatorData)
    result.response.signature = encode(response.signature)
    result.response.userHandle = encode(response.userHandle)
  }
  return result
}

// call runs one passkey request; an HTTP error (401 included) becomes an Error
// carrying the server's message, and an expired session goes to the login page.
const call = async (request: Promise<any>) => {
  let response: any
  try {
    response = await request
  } catch (e: any) {
    const msg = errorToMsg(e)
    if (isInvalidLogin(msg)) handleInvalidLogin()
    throw new Error(msg.msg || i18n.global.t('security.webauthnFailed'), { cause: e })
  }
  // Older backends answer an expired session with HTTP 200 "Invalid login".
  if (isInvalidLogin(normalizeResponse(response?.data))) handleInvalidLogin()
  return unwrap(response)
}

const unwrap = (response: any) => {
  const value = response.data
  if (!value?.success) throw new Error(value?.msg || i18n.global.t('security.webauthnFailed'))
  return value.obj
}

type ClientPlatform = 'windows' | 'macos' | 'ios' | 'android' | 'chromeos' | 'linux' | 'unknown'

const clientPlatform = (): ClientPlatform => {
  const userAgentPlatform = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ?? ''
  const source = `${userAgentPlatform} ${navigator.platform ?? ''} ${navigator.userAgent}`.toLowerCase()
  if (/iphone|ipad|ipod|\bios\b/.test(source)) return 'ios'
  if (/android/.test(source)) return 'android'
  if (/cros/.test(source)) return 'chromeos'
  if (/windows|win32|win64/.test(source)) return 'windows'
  if (/macintosh|macintel|macos|mac os/.test(source)) return 'macos'
  if (/linux/.test(source)) return 'linux'
  return 'unknown'
}

const passkeyName = (credential: PublicKeyCredential, platform: ClientPlatform): string => {
  const response: any = credential.response
  const transports: string[] = typeof response.getTransports === 'function' ? response.getTransports() : []
  const attachment = credential.authenticatorAttachment
  if (transports.some(item => ['usb', 'nfc', 'ble', 'smart-card'].includes(item)) || attachment === 'cross-platform') {
    return i18n.global.t('security.securityKey')
  }
  if (attachment === 'platform') {
    if (platform === 'windows') return i18n.global.t('security.windowsHello')
    if (platform === 'macos' || platform === 'ios') return i18n.global.t('security.icloudKeychain')
    if (platform === 'android' || platform === 'chromeos') return i18n.global.t('security.googlePasswordManager')
    return i18n.global.t('security.platformPasskey')
  }
  return i18n.global.t('security.passkey')
}

export async function registerPasskey(name = '') {
  if (typeof window === 'undefined' || !window.PublicKeyCredential || !navigator.credentials?.create) {
    throw new Error(i18n.global.t('security.webauthnFailed'))
  }
  const begin = await call(api.get('api/passkey-register-begin'))
  const credential = await navigator.credentials.create({ publicKey: publicKeyOptions(begin.options, true) as PublicKeyCredentialCreationOptions }) as PublicKeyCredential | null
  if (!credential) throw new Error(i18n.global.t('security.passkeyCancelled'))
  const platform = clientPlatform()
  const fallbackName = passkeyName(credential, platform)
  const params = new URLSearchParams({ sessionId: begin.sessionId, platform })
  if (name.trim()) params.set('name', name.trim())
  const result = await call(api.post(`api/passkey-register-finish?${params.toString()}`, serialize(credential), {
    headers: { 'Content-Type': 'application/json', 'X-WebAuthn-Session': begin.sessionId },
  }))
  return result?.name || name.trim() || fallbackName
}

export async function loginWithPasskey(username: string) {
  if (typeof window === 'undefined' || !window.PublicKeyCredential || !navigator.credentials?.get) {
    throw new Error(i18n.global.t('security.webauthnFailed'))
  }
  const begin = await call(api.get('api/passkey-login-begin', { params: { username } }))
  const credential = await navigator.credentials.get({ publicKey: publicKeyOptions(begin.options, false) as PublicKeyCredentialRequestOptions }) as PublicKeyCredential | null
  if (!credential) throw new Error(i18n.global.t('security.loginCancelled'))
  return await call(api.post(`api/passkey-login-finish?sessionId=${encodeURIComponent(begin.sessionId)}`, serialize(credential), {
    headers: { 'Content-Type': 'application/json', 'X-WebAuthn-Session': begin.sessionId },
  }))
}
