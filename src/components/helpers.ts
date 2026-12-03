// Pure helpers shared across reusable components.
// Kept free of Vue, Vuetify and '@/' imports so tests/ can import it directly with Node.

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

export function getStableItemKey(item: unknown, fallbackIndex: number): number {
  if (!item || typeof item !== 'object') return fallbackIndex
  let key = stableKeys.get(item)
  if (key === undefined) {
    key = nextStableKey++
    stableKeys.set(item, key)
  }
  return key
}

export function cloneDefault<T>(value: T): T {
  if (value === null || typeof value !== 'object') return value
  return structuredClone(value)
}

export function isSafeObjectKey(key: string): boolean {
  return typeof key === 'string' && key.length > 0 && !UNSAFE_KEYS.has(key)
}

export function isRedactedSecret(value: unknown): boolean {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  return trimmed === REDACTED_SECRET || trimmed.includes('•')
}

export function isVisibleSecret(value: unknown): boolean {
  return typeof value === 'string' && value.length > 0 && !isRedactedSecret(value)
}

export function readEditableSecret(value: unknown): string {
  return isVisibleSecret(value) ? (value as string) : ''
}

export function isStoredSecretRedacted(value: unknown, isSet: unknown, isCleared = false): boolean {
  if (isCleared) return false
  if (isVisibleSecret(value)) return false
  return isRedactedSecret(value) || Boolean(isSet)
}

export function applyWireGuardPrivateKeyInput(
  endpoint: Record<string, any>,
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

export function applyWireGuardPskInput(
  peer: Record<string, any>,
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

export function clearWireGuardPsk(peer: Record<string, any>): void {
  peer.pre_shared_key = ''
  peer.pre_shared_key_set = false
  peer.pre_shared_key_clear = true
}

export function updateWebSocketHostHeader(
  headers: Record<string, any> | undefined,
  newHost: string,
): Record<string, any> | undefined {
  const next: Record<string, any> =
    headers && typeof headers === 'object' && !Array.isArray(headers) ? { ...headers } : {}
  if (newHost !== '') {
    next.Host = newHost
    return next
  }
  delete next.Host
  return Object.keys(next).length > 0 ? next : undefined
}

export interface KeyValueEntry {
  name: string
  value: string
}

export function parseKeyValueMap(map: unknown, allowMulti: boolean): KeyValueEntry[] {
  const rows: KeyValueEntry[] = []
  if (!map || typeof map !== 'object' || Array.isArray(map)) return rows
  const record = map as Record<string, unknown>
  for (const key of Object.keys(record)) {
    if (!isSafeObjectKey(key)) continue
    const raw = record[key]
    if (allowMulti && Array.isArray(raw)) {
      for (const item of raw) {
        rows.push({ name: key, value: item == null ? '' : String(item) })
      }
    } else if (Array.isArray(raw)) {
      rows.push({ name: key, value: raw[0] == null ? '' : String(raw[0]) })
    } else {
      rows.push({ name: key, value: raw == null ? '' : String(raw) })
    }
  }
  return rows
}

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
    if (!isSafeObjectKey(key)) continue
    const value = row.value ?? ''
    if (allowMulti && Object.prototype.hasOwnProperty.call(result, key)) {
      const existing = result[key]
      if (Array.isArray(existing)) {
        existing.push(value)
      } else {
        result[key] = [existing, value]
      }
    } else {
      if (!Object.prototype.hasOwnProperty.call(result, key)) count++
      result[key] = value
    }
  }
  return count > 0 ? result : undefined
}

export function parsePortList(raw: string, separator = ','): number[] {
  if (!raw) return []
  return parsePortListFromTokens(raw.split(separator))
}

export function parsePortListFromTokens(tokens: readonly string[]): number[] {
  const ports: number[] = []
  for (const token of tokens) {
    const trimmed = String(token).trim()
    if (!/^\d+$/.test(trimmed)) continue
    const parsed = Number.parseInt(trimmed, 10)
    if (Number.isInteger(parsed) && parsed >= 0 && parsed <= 65535) {
      ports.push(parsed)
    }
  }
  return ports
}

export function parseDuration<T extends number | ''>(
  value: unknown,
  unit: 'ms' | 's' | 'm',
  fallback: T,
): number | T {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 ? value : fallback
  }
  if (typeof value !== 'string') return fallback
  const trimmed = value.trim()
  if (!trimmed) return fallback
  if (/^\d+(?:\.\d+)?$/.test(trimmed)) {
    const n = Number(trimmed)
    return Number.isFinite(n) ? Math.round(n) : fallback
  }
  const pattern = /(\d+(?:\.\d+)?)(ms|s|m|h)/g
  let totalMs = 0
  let consumed = 0
  for (const match of trimmed.matchAll(pattern)) {
    if (match.index !== consumed) return fallback
    consumed += match[0].length
    const unitKey = match[2] as 'ms' | 's' | 'm' | 'h'
    totalMs += Number(match[1]) * DURATION_UNITS_MS[unitKey]
  }
  if (consumed !== trimmed.length || !Number.isFinite(totalMs)) return fallback
  return Math.round(totalMs / DURATION_UNITS_MS[unit])
}

export function formatDuration(
  value: unknown,
  unit: 'ms' | 's' | 'm',
  minValue = 1,
): string | undefined {
  if (value === '' || value == null) return undefined
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n) || n < minValue) return undefined
  return `${Math.trunc(n)}${unit}`
}

export function parsePlainObjectJson(raw: unknown): Record<string, any> | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return {}
  try {
    const parsed = JSON.parse(trimmed)
    if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, any>
    }
  } catch {
    return null
  }
  return null
}

export function isPlainObject(value: unknown): value is Record<string, any> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}
