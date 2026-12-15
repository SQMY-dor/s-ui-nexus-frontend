/**
 * Normalized API response envelope returned by panel endpoints.
 */
export interface Msg<T = unknown> {
  success: boolean
  msg: string
  obj: T | null
  warning?: string
}

/**
 * Sentinel error message returned by the backend for expired or missing sessions,
 * either as HTTP 401 JSON (current backend) or as HTTP 200 JSON (older builds).
 */
export const INVALID_LOGIN = 'Invalid login'

/**
 * Normalizes an unknown HTTP payload into a safe {@link Msg} envelope without
 * echoing raw HTML or unverified error bodies.
 */
export function normalizeResponse<T = unknown>(data: unknown): Msg<T> {
  if (
    data !== null &&
    typeof data === 'object' &&
    'success' in data &&
    typeof data.success === 'boolean'
  ) {
    const value = data as Record<string, unknown>
    return {
      success: data.success,
      msg: typeof value.msg === 'string' ? value.msg : '',
      obj: (value.obj ?? null) as T | null,
      warning: typeof value.warning === 'string' ? value.warning : undefined,
    }
  }
  // Never echo arbitrary response bodies: they may contain a login page or secrets.
  return { success: false, msg: 'Invalid server response', obj: null }
}

/**
 * Returns true when a response envelope represents an unauthenticated session.
 */
export function isInvalidLogin(msg: Msg | null | undefined): boolean {
  return Boolean(msg) && !msg?.success && msg?.msg === INVALID_LOGIN
}

/**
 * Turns a rejected Axios request or thrown error into a {@link Msg}.
 * HTTP 401 always maps to {@link INVALID_LOGIN}; other HTTP errors preserve the
 * server's JSON `{ success, msg }` body when present.
 */
export function errorToMsg<T = unknown>(e: unknown): Msg<T> {
  if (e !== null && typeof e === 'object' && 'response' in e) {
    const response = (e as { response?: unknown }).response
    if (response !== null && typeof response === 'object') {
      const status = (response as { status?: unknown }).status
      if (status === 401) {
        return { success: false, msg: INVALID_LOGIN, obj: null }
      }
      const data = (response as { data?: unknown }).data
      if (
        data !== null &&
        typeof data === 'object' &&
        'success' in data &&
        typeof (data as { success?: unknown }).success === 'boolean'
      ) {
        const msg = normalizeResponse<T>(data)
        if (msg.msg) {
          return msg
        }
      }
    }
  }
  return { success: false, msg: String(e ?? 'Request failed'), obj: null }
}
