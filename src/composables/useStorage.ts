// Safe browser localStorage helpers. Kept free of Vue, Vuetify, and '@/'
// imports so Node tests can import this module directly.

function getLocalStorage(): Storage | null {
  try {
    if (typeof globalThis.localStorage === 'undefined') {
      return null
    }
    return globalThis.localStorage
  } catch {
    return null
  }
}

/**
 * Safely reads a string from `localStorage`, returning `fallback` when missing
 * or when storage access throws (e.g., private browsing, SSR, security policy).
 */
export function getStorageItem(key: string, fallback = ''): string {
  const storage = getLocalStorage()
  if (!storage) {
    return fallback
  }
  try {
    const value = storage.getItem(key)
    return value === null ? fallback : value
  } catch {
    return fallback
  }
}

/**
 * Safely writes a string to `localStorage`. Returns `false` on quota errors or
 * unavailable storage without throwing.
 */
export function setStorageItem(key: string, value: string): boolean {
  const storage = getLocalStorage()
  if (!storage) {
    return false
  }
  try {
    storage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

/**
 * Safely removes a key from `localStorage`. Returns `false` if storage access fails.
 */
export function removeStorageItem(key: string): boolean {
  const storage = getLocalStorage()
  if (!storage) {
    return false
  }
  try {
    storage.removeItem(key)
    return true
  } catch {
    return false
  }
}

/**
 * Safely parses a JSON value from `localStorage`, returning `fallback` when
 * missing, malformed, or rejected by an optional runtime validator.
 */
export function getStorageJson<T>(
  key: string,
  fallback: T,
  validate?: (value: unknown) => value is T,
): T {
  const raw = getStorageItem(key, '')
  if (raw === '') {
    return fallback
  }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (validate && !validate(parsed)) {
      return fallback
    }
    return parsed as T
  } catch {
    return fallback
  }
}

/**
 * Safely serializes and writes a JSON value to `localStorage`.
 */
export function setStorageJson(key: string, value: unknown): boolean {
  try {
    const serialized = JSON.stringify(value)
    if (typeof serialized !== 'string') {
      return false
    }
    return setStorageItem(key, serialized)
  } catch {
    return false
  }
}

/**
 * Safely reads a `"true"` / `"false"` boolean from `localStorage`, degrading to
 * `fallback` on missing or corrupt values.
 */
export function getStorageBoolean(key: string, fallback = false): boolean {
  const raw = getStorageItem(key, '')
  if (raw === 'true') {
    return true
  }
  if (raw === 'false') {
    return false
  }
  return fallback
}

/**
 * Safely reads an enumerated string value from `localStorage`, degrading to
 * `fallback` when missing or not present in `allowed`.
 */
export function getStorageEnum<T extends string>(
  key: string,
  allowed: readonly T[],
  fallback: T,
): T {
  const raw = getStorageItem(key, '')
  if ((allowed as readonly string[]).includes(raw)) {
    return raw as T
  }
  return fallback
}
