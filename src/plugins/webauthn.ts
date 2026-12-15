import { type AxiosResponse } from 'axios'
import { i18n } from '@/locales'
import { api } from './api'
import { handleInvalidLogin } from './httputil'
import { errorToMsg, isInvalidLogin, normalizeResponse } from './response'

interface EncodedCredentialDescriptor {
  id: string
  type: PublicKeyCredentialType
  transports?: AuthenticatorTransport[]
}

interface EncodedUserEntity {
  id: string
  name: string
  displayName: string
}

interface EncodedPublicKeyPayload {
  publicKey?: Record<string, unknown>
  response?: Record<string, unknown>
  challenge?: string
  user?: EncodedUserEntity
  excludeCredentials?: EncodedCredentialDescriptor[]
  allowCredentials?: EncodedCredentialDescriptor[]
  [key: string]: unknown
}

interface PasskeyBeginObj {
  sessionId: string
  options: EncodedPublicKeyPayload
}

interface PasskeyFinishObj {
  name?: string
  [key: string]: unknown
}

/**
 * JSON-serializable WebAuthn credential payload sent back to passkey finish endpoints.
 */
export interface SerializedCredential {
  id: string
  type: string
  rawId: string | null
  clientExtensionResults: AuthenticationExtensionsClientOutputs
  authenticatorAttachment: string | null
  response: {
    clientDataJSON: string | null
    attestationObject?: string | null
    transports?: string[]
    authenticatorData?: string | null
    signature?: string | null
    userHandle?: string | null
  }
}

interface AttestationLikeResponse {
  clientDataJSON: ArrayBuffer
  attestationObject?: ArrayBuffer
  getTransports?: () => string[]
  authenticatorData?: ArrayBuffer
  signature?: ArrayBuffer
  userHandle?: ArrayBuffer | null
}

const decode = (value: string): ArrayBuffer => {
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(i18n.global.t('security.webauthnFailed'))
  }
  const base64 =
    value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4)
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index++) {
    bytes[index] = binary.charCodeAt(index)
  }
  return bytes.buffer
}

const encode = (value: ArrayBuffer | null | undefined): string | null => {
  if (value === null || value === undefined) {
    return null
  }
  const bytes = new Uint8Array(value)
  let binary = ''
  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const extractSourceOptions = (payload: EncodedPublicKeyPayload): Record<string, unknown> => {
  const candidate = payload.publicKey ?? payload.response ?? payload
  return structuredClone(candidate) as Record<string, unknown>
}

const publicKeyOptions = (
  payload: EncodedPublicKeyPayload,
  registration: boolean,
): PublicKeyCredentialCreationOptions | PublicKeyCredentialRequestOptions => {
  const source = extractSourceOptions(payload)
  source.challenge = decode(String(source.challenge ?? ''))
  if (registration) {
    const user = source.user as EncodedUserEntity
    source.user = { ...user, id: decode(user.id) }
    const exclude = (source.excludeCredentials ?? []) as EncodedCredentialDescriptor[]
    source.excludeCredentials = exclude.map((item) => ({ ...item, id: decode(item.id) }))
    return source as unknown as PublicKeyCredentialCreationOptions
  } else {
    const allow = (source.allowCredentials ?? []) as EncodedCredentialDescriptor[]
    source.allowCredentials = allow.map((item) => ({ ...item, id: decode(item.id) }))
    return source as unknown as PublicKeyCredentialRequestOptions
  }
}

const serialize = (credential: PublicKeyCredential): SerializedCredential => {
  const response = credential.response as unknown as AttestationLikeResponse
  const result: SerializedCredential = {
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
    result.response.transports =
      typeof response.getTransports === 'function' ? response.getTransports() : []
  } else {
    result.response.authenticatorData = encode(response.authenticatorData)
    result.response.signature = encode(response.signature)
    result.response.userHandle = encode(response.userHandle)
  }
  return result
}

const unwrap = <T>(response: AxiosResponse<unknown>): T => {
  const normalized = normalizeResponse<T>(response.data)
  if (!normalized.success) {
    throw new Error(normalized.msg || i18n.global.t('security.webauthnFailed'))
  }
  return normalized.obj as T
}

// call runs one passkey request; an HTTP error (401 included) becomes an Error
// carrying the server's message, and an expired session goes to the login page.
const call = async <T>(request: Promise<AxiosResponse<unknown>>): Promise<T> => {
  let response: AxiosResponse<unknown>
  try {
    response = await request
  } catch (e: unknown) {
    const msg = errorToMsg(e)
    if (isInvalidLogin(msg)) {
      void handleInvalidLogin()
    }
    throw new Error(msg.msg || i18n.global.t('security.webauthnFailed'), { cause: e })
  }
  // Older backends answer an expired session with HTTP 200 "Invalid login".
  if (isInvalidLogin(normalizeResponse(response?.data))) {
    void handleInvalidLogin()
  }
  return unwrap<T>(response)
}

type ClientPlatform = 'windows' | 'macos' | 'ios' | 'android' | 'chromeos' | 'linux' | 'unknown'

const clientPlatform = (): ClientPlatform => {
  const userAgentPlatform =
    (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ??
    ''
  const source =
    `${userAgentPlatform} ${navigator.platform ?? ''} ${navigator.userAgent}`.toLowerCase()
  if (/iphone|ipad|ipod|\bios\b/.test(source)) {
    return 'ios'
  }
  if (/android/.test(source)) {
    return 'android'
  }
  if (/cros/.test(source)) {
    return 'chromeos'
  }
  if (/windows|win32|win64/.test(source)) {
    return 'windows'
  }
  if (/macintosh|macintel|macos|mac os/.test(source)) {
    return 'macos'
  }
  if (/linux/.test(source)) {
    return 'linux'
  }
  return 'unknown'
}

const passkeyName = (credential: PublicKeyCredential, platform: ClientPlatform): string => {
  const response = credential.response as unknown as AttestationLikeResponse
  const transports: string[] =
    typeof response.getTransports === 'function' ? response.getTransports() : []
  const attachment = credential.authenticatorAttachment
  if (
    transports.some((item) => ['usb', 'nfc', 'ble', 'smart-card'].includes(item)) ||
    attachment === 'cross-platform'
  ) {
    return i18n.global.t('security.securityKey')
  }
  if (attachment === 'platform') {
    if (platform === 'windows') {
      return i18n.global.t('security.windowsHello')
    }
    if (platform === 'macos' || platform === 'ios') {
      return i18n.global.t('security.icloudKeychain')
    }
    if (platform === 'android' || platform === 'chromeos') {
      return i18n.global.t('security.googlePasswordManager')
    }
    return i18n.global.t('security.platformPasskey')
  }
  return i18n.global.t('security.passkey')
}

/**
 * Registers a new WebAuthn passkey for the currently authenticated admin user
 * and returns the stored passkey display name.
 */
export async function registerPasskey(name = ''): Promise<string> {
  if (
    typeof window === 'undefined' ||
    !window.PublicKeyCredential ||
    !navigator.credentials?.create
  ) {
    throw new Error(i18n.global.t('security.webauthnFailed'))
  }
  const begin = await call<PasskeyBeginObj>(api.get('api/passkey-register-begin'))
  const credential = (await navigator.credentials.create({
    publicKey: publicKeyOptions(begin.options, true) as PublicKeyCredentialCreationOptions,
  })) as PublicKeyCredential | null
  if (!credential) {
    throw new Error(i18n.global.t('security.passkeyCancelled'))
  }
  const platform = clientPlatform()
  const fallbackName = passkeyName(credential, platform)
  const params = new URLSearchParams({ sessionId: begin.sessionId, platform })
  if (name.trim()) {
    params.set('name', name.trim())
  }
  const result = await call<PasskeyFinishObj | null>(
    api.post(`api/passkey-register-finish?${params.toString()}`, serialize(credential), {
      headers: { 'Content-Type': 'application/json', 'X-WebAuthn-Session': begin.sessionId },
    }),
  )
  return result?.name || name.trim() || fallbackName
}

/**
 * Authenticates a user with a registered WebAuthn passkey.
 */
export async function loginWithPasskey(username: string): Promise<unknown> {
  if (typeof window === 'undefined' || !window.PublicKeyCredential || !navigator.credentials?.get) {
    throw new Error(i18n.global.t('security.webauthnFailed'))
  }
  const begin = await call<PasskeyBeginObj>(
    api.get('api/passkey-login-begin', { params: { username } }),
  )
  const credential = (await navigator.credentials.get({
    publicKey: publicKeyOptions(begin.options, false) as PublicKeyCredentialRequestOptions,
  })) as PublicKeyCredential | null
  if (!credential) {
    throw new Error(i18n.global.t('security.loginCancelled'))
  }
  return await call<unknown>(
    api.post(
      `api/passkey-login-finish?sessionId=${encodeURIComponent(begin.sessionId)}`,
      serialize(credential),
      {
        headers: { 'Content-Type': 'application/json', 'X-WebAuthn-Session': begin.sessionId },
      },
    ),
  )
}
