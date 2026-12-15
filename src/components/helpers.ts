// Pure helpers shared across reusable components.
// Kept free of Vue, Vuetify and '@/' imports so tests/ can import it directly with Node.

/** Sentinel placeholder stored when a secret exists on the server but is redacted from API responses. */
export const REDACTED_SECRET = '[redacted]'

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

const DURATION_UNITS_MS: Record<'ms' | 's' | 'm' | 'h', number> = {
  ms: 1,
  s: 1000,
  m: 60_000,
  h: 3_600_000,
}

const stableKeys = new WeakMap<object, number>()
let nextStableKey = 1

/** Structural target for WireGuard endpoint private key updates. */
export interface WireGuardPrivateKeyTarget {
  private_key?: string
  private_key_set?: boolean
}

/** Structural target for WireGuard peer pre-shared key updates. */
export interface WireGuardPskTarget {
  pre_shared_key?: string
  pre_shared_key_set?: boolean
  pre_shared_key_clear?: boolean
}

/** Editable key-value row representation for header and map editors. */
export interface KeyValueEntry {
  name: string
  value: string
}

/** Returns a stable numeric Vue `:key` for an object without mutating it. */
export function getStableItemKey(item: unknown, fallbackIndex: number): number {
  if (item === null || item === undefined || typeof item !== 'object') {
    return fallbackIndex
  }
  let key = stableKeys.get(item)
  if (key === undefined) {
    key = nextStableKey++
    stableKeys.set(item, key)
  }
  return key
}

/** Deep-clones default configuration structures to avoid shared mutable references. */
export function cloneDefault<T>(value: T): T {
  if (value === null || typeof value !== 'object') {
    return value
  }
  return structuredClone(value)
}

/** Checks that a dynamic object key is non-empty and cannot pollute object prototypes. */
export function isSafeObjectKey(key: string): boolean {
  return typeof key === 'string' && key.length > 0 && !UNSAFE_KEYS.has(key)
}

/** Returns true when a secret value is a redacted placeholder or bullet mask. */
export function isRedactedSecret(value: unknown): boolean {
  if (typeof value !== 'string') {
    return false
  }
  const trimmed = value.trim()
  return trimmed === REDACTED_SECRET || trimmed.includes('•')
}

/** Returns true when a secret value is a non-empty, unredacted string. */
export function isVisibleSecret(value: unknown): boolean {
  return typeof value === 'string' && value.length > 0 && !isRedactedSecret(value)
}

/** Returns the secret string for editable form inputs, or empty string when redacted/absent. */
export function readEditableSecret(value: unknown): string {
  return isVisibleSecret(value) ? (value as string) : ''
}

/** Returns true when a stored secret exists on the server and is currently redacted in the UI. */
export function isStoredSecretRedacted(value: unknown, isSet: unknown, isCleared = false): boolean {
  if (isCleared) {
    return false
  }
  if (isVisibleSecret(value)) {
    return false
  }
  return isRedactedSecret(value) || Boolean(isSet)
}

/** Applies user input to a WireGuard endpoint's private key while preserving redacted server secrets. */
export function applyWireGuardPrivateKeyInput(
  endpoint: WireGuardPrivateKeyTarget,
  input: string,
  hadStoredSecret: boolean,
): void {
  if (isVisibleSecret(input)) {
    endpoint.private_key = input
    endpoint.private_key_set = true
  } else if (hadStoredSecret) {
    endpoint.private_key = REDACTED_SECRET
    endpoint.private_key_set = true
  } else {
    endpoint.private_key = ''
    endpoint.private_key_set = false
  }
}

/** Applies user input to a WireGuard peer's pre-shared key while respecting explicit clear flags. */
export function applyWireGuardPskInput(
  peer: WireGuardPskTarget,
  input: string,
  hadStoredSecret: boolean,
): void {
  if (isVisibleSecret(input)) {
    peer.pre_shared_key = input
    peer.pre_shared_key_set = true
    delete peer.pre_shared_key_clear
  } else if (hadStoredSecret && !peer.pre_shared_key_clear) {
    peer.pre_shared_key = REDACTED_SECRET
    peer.pre_shared_key_set = true
  } else {
    peer.pre_shared_key = ''
    peer.pre_shared_key_set = false
  }
}

/** Explicitly clears a WireGuard peer's pre-shared key so the backend removes the stored secret. */
export function clearWireGuardPsk(peer: WireGuardPskTarget): void {
  peer.pre_shared_key = ''
  peer.pre_shared_key_set = false
  peer.pre_shared_key_clear = true
}

/** Updates or removes the `Host` header in a WebSocket headers map while preserving other headers. */
export function updateWebSocketHostHeader<
  T extends Record<string, unknown> = Record<string, string | undefined>,
>(headers: T | undefined, newHost: string): (T & { Host?: string }) | undefined {
  const next: Record<string, unknown> =
    headers !== undefined &&
    headers !== null &&
    typeof headers === 'object' &&
    !Array.isArray(headers)
      ? { ...headers }
      : {}
  if (newHost !== '') {
    next.Host = newHost
    return next as T & { Host?: string }
  }
  delete next.Host
  return Object.keys(next).length > 0 ? (next as T & { Host?: string }) : undefined
}

/** Converts an object map into editable key-value rows, skipping unsafe prototype keys. */
export function parseKeyValueMap(map: unknown, allowMulti: boolean): KeyValueEntry[] {
  const rows: KeyValueEntry[] = []
  if (map === null || map === undefined || typeof map !== 'object' || Array.isArray(map)) {
    return rows
  }
  const record = map as Record<string, unknown>
  for (const key of Object.keys(record)) {
    if (!isSafeObjectKey(key)) {
      continue
    }
    const raw = record[key]
    if (allowMulti && Array.isArray(raw)) {
      for (const item of raw) {
        rows.push({
          name: key,
          value: item === null || item === undefined ? '' : String(item),
        })
      }
    } else if (Array.isArray(raw)) {
      rows.push({
        name: key,
        value: raw[0] === null || raw[0] === undefined ? '' : String(raw[0]),
      })
    } else {
      rows.push({
        name: key,
        value: raw === null || raw === undefined ? '' : String(raw),
      })
    }
  }
  return rows
}

/** Serializes editable key-value rows back into a multi-value header map or strict string map. */
export function serializeKeyValueMap(
  rows: readonly KeyValueEntry[],
  allowMulti: true,
): Record<string, string | string[]> | undefined
export function serializeKeyValueMap(
  rows: readonly KeyValueEntry[],
  allowMulti: false,
): Record<string, string> | undefined
export function serializeKeyValueMap(
  rows: readonly KeyValueEntry[],
  allowMulti: boolean,
): Record<string, string | string[]> | undefined {
  const result: Record<string, string | string[]> = {}
  let count = 0
  for (const row of rows) {
    const key = row.name
    if (!isSafeObjectKey(key)) {
      continue
    }
    const value = row.value ?? ''
    if (allowMulti && Object.prototype.hasOwnProperty.call(result, key)) {
      const existing = result[key]
      if (Array.isArray(existing)) {
        existing.push(value)
      } else {
        result[key] = [existing, value]
      }
    } else {
      if (!Object.prototype.hasOwnProperty.call(result, key)) {
        count++
      }
      result[key] = value
    }
  }
  return count > 0 ? result : undefined
}

/** Parses a separated list of TCP/UDP port numbers, discarding invalid or out-of-range values. */
export function parsePortList(raw: string, separator = ','): number[] {
  if (!raw) {
    return []
  }
  return parsePortListFromTokens(raw.split(separator))
}

/** Parses an array of string tokens into valid TCP/UDP port numbers (0..65535). */
export function parsePortListFromTokens(tokens: readonly string[]): number[] {
  const ports: number[] = []
  for (const token of tokens) {
    const trimmed = String(token).trim()
    if (!/^\d+$/.test(trimmed)) {
      continue
    }
    const parsed = Number.parseInt(trimmed, 10)
    if (Number.isInteger(parsed) && parsed >= 0 && parsed <= 65535) {
      ports.push(parsed)
    }
  }
  return ports
}

/** Parses a Go/sing-box duration string (e.g. `1m30s`, `500ms`) into the requested unit. */
export function parseDuration<T extends number | ''>(
  value: unknown,
  unit: 'ms' | 's' | 'm',
  fallback: T,
): number | T {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 ? value : fallback
  }
  if (typeof value !== 'string') {
    return fallback
  }
  const trimmed = value.trim()
  if (!trimmed) {
    return fallback
  }
  if (/^\d+(?:\.\d+)?$/.test(trimmed)) {
    const n = Number(trimmed)
    return Number.isFinite(n) ? Math.round(n) : fallback
  }
  const pattern = /(\d+(?:\.\d+)?)(ms|s|m|h)/g
  let totalMs = 0
  let consumed = 0
  for (const match of trimmed.matchAll(pattern)) {
    if (match.index !== consumed) {
      return fallback
    }
    consumed += match[0].length
    const unitKey = match[2] as 'ms' | 's' | 'm' | 'h'
    totalMs += Number(match[1]) * DURATION_UNITS_MS[unitKey]
  }
  if (consumed !== trimmed.length || !Number.isFinite(totalMs)) {
    return fallback
  }
  return Math.round(totalMs / DURATION_UNITS_MS[unit])
}

/** Formats a numeric duration value with the given unit suffix, returning undefined below `minValue`. */
export function formatDuration(
  value: unknown,
  unit: 'ms' | 's' | 'm',
  minValue = 1,
): string | undefined {
  if (value === '' || value === null || value === undefined) {
    return undefined
  }
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n) || n < minValue) {
    return undefined
  }
  return `${Math.trunc(n)}${unit}`
}

/** Parses a JSON string strictly as a plain object, returning `{}` for empty input or `null` on invalid JSON/non-object. */
export function parsePlainObjectJson(raw: unknown): Record<string, unknown> | null {
  if (typeof raw !== 'string') {
    return null
  }
  const trimmed = raw.trim()
  if (!trimmed) {
    return {}
  }
  try {
    const parsed: unknown = JSON.parse(trimmed)
    if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>
    }
  } catch {
    return null
  }
  return null
}

/** Type guard verifying that a value is a non-null, non-array plain object. */
export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}
