/**
 * Deep-clones a plain JSON-serializable value.
 */
export function clonePlain<T>(value: T): T {
  return value === null || value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T)
}

/**
 * Returns a new numerically sorted array of IDs (ascending).
 */
export function sortNumericIds(ids: readonly number[] | null | undefined): number[] {
  if (!Array.isArray(ids) || ids.length === 0) {
    return []
  }
  return [...ids].sort((a, b) => a - b)
}

/**
 * Returns true when a WireGuard secret value represents a redacted placeholder.
 */
export function isRedactedWgSecret(value: unknown): boolean {
  const text = String(value ?? '').trim()
  return text === '[redacted]' || text.includes('•')
}

/**
 * Returns true when a value is a valid 44-character base64 WireGuard key.
 */
export function isValidWgKey(value: unknown): boolean {
  if (typeof value !== 'string') {
    return false
  }
  return /^[A-Za-z0-9+/]{43}=$/.test(value.trim())
}

/**
 * Parses `PrivateKey:` and `PublicKey:` lines returned by `api/keypairs`.
 */
export function parseWgKeypair(lines: unknown): { private_key: string; public_key: string } {
  const result = { private_key: '', public_key: '' }
  if (!Array.isArray(lines)) {
    return result
  }
  for (const rawLine of lines) {
    const line = String(rawLine ?? '')
    if (line.startsWith('PrivateKey:')) {
      const val = line.slice('PrivateKey:'.length).trim()
      if (isValidWgKey(val)) {
        result.private_key = val
      }
    } else if (line.startsWith('PublicKey:')) {
      const val = line.slice('PublicKey:'.length).trim()
      if (isValidWgKey(val)) {
        result.public_key = val
      }
    }
  }
  return result
}

/**
 * Computes the `hostIndex`-th usable host address (`/32` or `/128`) within an IPv4/IPv6 CIDR.
 */
export function cidrHost(cidr: string, hostIndex: number): string {
  const raw = String(cidr || '').trim()
  const slashParts = raw.split('/')
  if (slashParts.length !== 2) {
    return ''
  }
  const [address, bitsText] = slashParts
  if (!address || !/^\d+$/.test(bitsText)) {
    return ''
  }
  const bits = Number(bitsText)
  const ipv6 = address.includes(':')
  const width = ipv6 ? 128 : 32
  if (!Number.isInteger(bits) || bits < 0 || bits > width) {
    return ''
  }
  if (!Number.isInteger(hostIndex) || hostIndex < 1) {
    return ''
  }

  let value = 0n
  if (ipv6) {
    const halves = address.split('::')
    if (halves.length > 2) {
      return ''
    }
    const left = halves[0] ? halves[0].split(':') : []
    const right = halves.length === 2 && halves[1] ? halves[1].split(':') : []
    const missing = 8 - left.length - right.length
    if (halves.length === 1 && missing !== 0) {
      return ''
    }
    if (halves.length === 2 && missing < 1) {
      return ''
    }
    const groups = [...left, ...Array<string>(missing).fill('0'), ...right]
    for (const group of groups) {
      if (!/^[0-9a-fA-F]{1,4}$/.test(group)) {
        return ''
      }
      const parsed = Number.parseInt(group, 16)
      value = (value << 16n) | BigInt(parsed)
    }
  } else {
    const rawParts = address.split('.')
    if (rawParts.length !== 4 || rawParts.some((part) => !/^\d+$/.test(part))) {
      return ''
    }
    const parts = rawParts.map((part) => Number(part))
    if (parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) {
      return ''
    }
    for (const part of parts) {
      value = (value << 8n) | BigInt(part)
    }
  }

  const hostBits = BigInt(width - bits)
  const hostCount = 1n << hostBits
  const offset = BigInt(hostIndex)
  if (offset < 1n || offset >= hostCount || (!ipv6 && offset === hostCount - 1n)) {
    return ''
  }
  const network = (value >> hostBits) << hostBits
  const host = network + offset
  if (!ipv6) {
    const parts = [24n, 16n, 8n, 0n].map((shift) => Number((host >> shift) & 255n))
    return `${parts.join('.')}/32`
  }
  const groups: string[] = []
  for (let shift = 112n; shift >= 0n; shift -= 16n) {
    groups.push(((host >> shift) & 0xffffn).toString(16))
  }
  return `${groups.join(':')}/128`
}

/**
 * Canonicalizes an IPv4 or IPv6 host CIDR string for duplicate comparison.
 */
export function canonicalHostPrefix(value: string): string {
  const trimmed = String(value || '').trim()
  if (!trimmed) {
    return ''
  }
  const [address, prefix = ''] = trimmed.split('/')
  if (!address.includes(':')) {
    return `${address.trim()}/${prefix.trim()}`
  }
  try {
    return `${new URL(`http://[${address.trim()}]/`).hostname.slice(1, -1).toLowerCase()}/${prefix.trim()}`
  } catch {
    return `${address.trim().toLowerCase()}/${prefix.trim()}`
  }
}

/** Minimal WireGuard peer fields inspected when allocating tunnel IP addresses. */
export interface WgPeerIpLike {
  assigned_ipv4?: string
  assigned_ipv6?: string
  runtime_allowed_ips?: string[]
  server_allowed_ips?: string[]
  allowed_ips?: string[]
}

/** Minimal WireGuard endpoint fields inspected when allocating tunnel IP addresses. */
export interface WgEndpointLike {
  tunnel_ipv4_cidr?: string
  tunnel_ipv6_cidr?: string
  address?: string[]
  peers?: WgPeerIpLike[]
}

/**
 * Finds the first unused IPv4 or IPv6 tunnel address for a new WireGuard peer.
 */
export function findFreeWgIP(endpoint: WgEndpointLike | null | undefined, ipv6: boolean): string {
  const cidr = ipv6 ? endpoint?.tunnel_ipv6_cidr : endpoint?.tunnel_ipv4_cidr
  if (!cidr || !String(cidr).trim()) {
    return ''
  }
  const peers = Array.isArray(endpoint?.peers) ? endpoint.peers : []
  const rawEntries: string[] = [
    ...(Array.isArray(endpoint?.address) ? endpoint.address : []),
    ...peers.flatMap((peer) => [
      ...(peer?.assigned_ipv4 ? [peer.assigned_ipv4] : []),
      ...(peer?.assigned_ipv6 ? [peer.assigned_ipv6] : []),
      ...(Array.isArray(peer?.runtime_allowed_ips) ? peer.runtime_allowed_ips : []),
      ...(Array.isArray(peer?.server_allowed_ips) ? peer.server_allowed_ips : []),
      ...(Array.isArray(peer?.allowed_ips) ? peer.allowed_ips : []),
    ]),
  ]
  const used = new Set<string>(
    rawEntries.filter(Boolean).map((entry) => canonicalHostPrefix(entry)),
  )

  const limit = 65536
  for (let i = 1; i < limit; i++) {
    const candidate = cidrHost(cidr, i)
    if (!candidate) {
      break
    }
    if (!used.has(canonicalHostPrefix(candidate))) {
      return candidate
    }
  }
  return ''
}

/** Selection scope for bulk client operations. */
export interface BulkClientSelection {
  model: string
  values: readonly unknown[]
}

/**
 * Filters a client list according to the bulk selection mode (`all`, `group`, `client`).
 */
export function selectTargetClients<T extends { id?: number; group?: string }>(
  clients: readonly T[] | null | undefined,
  selection: BulkClientSelection,
): T[] {
  const list = Array.isArray(clients) ? clients : []
  const values = Array.isArray(selection?.values) ? selection.values : []
  switch (selection?.model) {
    case 'all':
      return [...list]
    case 'group':
      return list.filter((c) => values.includes(c.group))
    case 'client':
      return list.filter((c) => values.includes(c.id))
    default:
      return []
  }
}

/** Editable fields applied during a bulk client update. */
export interface BulkClientEditData {
  enable: boolean | null
  addDays: number
  addVolume: number
  inboundTags: number[]
}

/** Minimal mutable client fields touched by {@link applyBulkClientChanges}. */
export interface BulkClientRecord {
  enable?: boolean
  volume?: number
  expiry?: number
  up?: number
  down?: number
  inbounds?: number[]
}

/**
 * Produces deep-cloned copies of `targets` with bulk limit or inbound updates applied.
 */
export function applyBulkClientChanges<T extends BulkClientRecord>(
  targets: readonly T[],
  actionMode: string,
  editData: BulkClientEditData,
  nowSec = Date.now() / 1000,
): T[] {
  const cloned = targets.map((client) => clonePlain(client))
  const addVolume = Number.isFinite(Number(editData.addVolume)) ? Number(editData.addVolume) : 0
  const addDays = Number.isFinite(Number(editData.addDays)) ? Number(editData.addDays) : 0
  const inboundTags = Array.isArray(editData.inboundTags) ? editData.inboundTags : []

  switch (actionMode) {
    case 'change_limits':
      cloned.forEach((c) => {
        const volume = c.volume ?? 0
        if (addVolume !== 0 && volume > 0) {
          c.volume = Math.max(0, Math.round(volume + addVolume * 1024 ** 3))
        }
        const expiry = c.expiry ?? 0
        if (addDays !== 0 && expiry > 0) {
          c.expiry = Math.max(0, Math.round(expiry + addDays * (24 * 60 * 60)))
        }
        const nextVolume = c.volume ?? 0
        const nextExpiry = c.expiry ?? 0
        if (editData.enable === true) {
          c.enable =
            (nextVolume === 0 || (c.up ?? 0) + (c.down ?? 0) < nextVolume) &&
            (nextExpiry === 0 || nextExpiry > nowSec)
        } else if (editData.enable === false) {
          c.enable = false
        }
      })
      break
    case 'add_inbounds':
      cloned.forEach((c) => {
        const current = Array.isArray(c.inbounds) ? [...c.inbounds] : []
        inboundTags.forEach((tag) => {
          if (!current.includes(tag)) {
            current.push(tag)
          }
        })
        c.inbounds = sortNumericIds(current)
      })
      break
    case 'remove_inbounds':
      cloned.forEach((c) => {
        const current = Array.isArray(c.inbounds) ? c.inbounds : []
        c.inbounds = sortNumericIds(current.filter((id) => !inboundTags.includes(id)))
      })
      break
    default:
      break
  }
  return cloned
}

/**
 * Generates a unique tag against `usedTags` and records the returned tag in `usedTags`.
 */
export function deduplicateTag(
  rawTag: string,
  fallbackPrefix: string,
  usedTags: Set<string>,
): string {
  const base = String(rawTag || '').trim() || fallbackPrefix
  let candidate = base
  let suffix = 1
  while (usedTags.has(candidate)) {
    candidate = `${base}-${suffix}`
    suffix++
  }
  usedTags.add(candidate)
  return candidate
}

/** Minimal inbound fields inspected by {@link validateInbound}. */
export interface InboundLike {
  type?: string
  tag?: string
  listen_port?: number | string
  tls_id?: number | string
  tls?: { enabled?: boolean }
}

/**
 * Validates an inbound configuration's tag, listener port, and required TLS settings.
 */
export function validateInbound(
  inbound: InboundLike | null | undefined,
  onlyTlsTypes: readonly string[],
): boolean {
  if (!inbound || typeof inbound !== 'object') {
    return false
  }
  if (!String(inbound.tag ?? '').trim()) {
    return false
  }
  if (inbound.type !== 'tun') {
    const port = Number(inbound.listen_port)
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      return false
    }
  }
  if (typeof inbound.type === 'string' && onlyTlsTypes.includes(inbound.type)) {
    const hasTlsId = Number(inbound.tls_id) > 0
    const hasInlineTls = Boolean(inbound.tls?.enabled)
    if (!hasTlsId && !hasInlineTls) {
      return false
    }
  }
  return true
}

/**
 * Validates that a string is an external `http:` or `https:` URL with a non-empty hostname.
 */
export function validateExternalHttpUrl(rawUrl: string): URL | null {
  const trimmed = String(rawUrl || '').trim()
  if (!trimmed) {
    return null
  }
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null
    }
    if (!parsed.hostname) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

/** Extracted route configuration block accepted by route import flows. */
export interface ExtractedRouteBlock {
  rules?: Record<string, unknown>[]
  rule_set?: Record<string, unknown>[]
  final?: string
}

/**
 * Extracts and validates `rules`, `rule_set`, and `final` from an imported sing-box JSON object.
 */
export function extractRouteBlock(obj: unknown): ExtractedRouteBlock | null {
  if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) {
    return null
  }
  const root = obj as Record<string, unknown>
  const candidate =
    root.route !== null && typeof root.route === 'object' && !Array.isArray(root.route)
      ? (root.route as Record<string, unknown>)
      : root
  const hasValidRules = Array.isArray(candidate.rules)
  const hasValidRuleSet = Array.isArray(candidate.rule_set)
  if (!hasValidRules && !hasValidRuleSet) {
    return null
  }
  if (candidate.rules !== undefined && !hasValidRules) {
    return null
  }
  if (candidate.rule_set !== undefined && !hasValidRuleSet) {
    return null
  }
  const out: ExtractedRouteBlock = {}
  if (hasValidRules) {
    out.rules = (candidate.rules as unknown[]).filter(
      (r): r is Record<string, unknown> => r !== null && typeof r === 'object' && !Array.isArray(r),
    )
  }
  if (hasValidRuleSet) {
    out.rule_set = (candidate.rule_set as unknown[]).filter(
      (rs): rs is Record<string, unknown> =>
        rs !== null && typeof rs === 'object' && !Array.isArray(rs),
    )
  }
  if (typeof candidate.final === 'string' && candidate.final.trim()) {
    out.final = candidate.final.trim()
  }
  return out
}

/**
 * Derives a default rule-set tag from the basename or hostname of a remote URL.
 */
export function urlToRulesetTag(rawUrl: string): string {
  const parsed = validateExternalHttpUrl(rawUrl)
  if (parsed) {
    const segments = parsed.pathname.split('/').filter(Boolean)
    const lastSegment = segments.pop() ?? ''
    if (lastSegment) {
      try {
        const decoded = decodeURIComponent(lastSegment)
        const base = decoded.replace(/\.[^.]+$/, '').trim()
        if (base) {
          return base
        }
      } catch {
        const base = lastSegment.replace(/\.[^.]+$/, '').trim()
        if (base) {
          return base
        }
      }
    }
    return parsed.hostname
  }
  const parts = String(rawUrl || '')
    .split('/')
    .filter(Boolean)
  const last = parts[parts.length - 1] ?? ''
  return last.replace(/\.[^.]+$/, '').trim() || String(rawUrl || '').trim()
}

/** Preview row produced by {@link parseRulesetImportLines}. */
export interface RulesetImportItem {
  tag: string
  url: string
  format: string
  exists: boolean
}

/**
 * Parses newline-delimited rule-set URLs into deduplicated import preview items.
 */
export function parseRulesetImportLines(
  rawText: string,
  existingTags: Iterable<string>,
  format: string,
): RulesetImportItem[] {
  const seenUrls = new Set<string>()
  const items: RulesetImportItem[] = []
  for (const line of String(rawText || '').split('\n')) {
    const trimmed = line.trim()
    if (!trimmed) {
      continue
    }
    const parsed = validateExternalHttpUrl(trimmed)
    if (!parsed) {
      continue
    }
    const normalizedUrl = parsed.href
    if (seenUrls.has(normalizedUrl)) {
      continue
    }
    seenUrls.add(normalizedUrl)
    items.push({
      tag: urlToRulesetTag(normalizedUrl),
      url: normalizedUrl,
      format,
      exists: false,
    })
  }
  return recomputeRulesetPreviewExists(items, existingTags)
}

/**
 * Recomputes duplicate/existing tag flags across a list of rule-set import items.
 */
export function recomputeRulesetPreviewExists(
  items: readonly RulesetImportItem[],
  existingTags: Iterable<string>,
): RulesetImportItem[] {
  const taken = new Set<string>(existingTags)
  return items.map((item) => {
    const exists = !item.tag || taken.has(item.tag)
    if (!exists) {
      taken.add(item.tag)
    }
    return { ...item, exists }
  })
}

/**
 * Builds the subscription URL for a client using `subId` (preferred) or `name`.
 */
export function buildClientSubUrl(
  subURI: string,
  client: { subId?: string; name?: string } | null | undefined,
): string {
  const key = client?.subId || client?.name
  if (!key) {
    return ''
  }
  return String(subURI || '') + encodeURIComponent(key)
}

/**
 * Builds a `sing-box://import-remote-profile` deep link for a client.
 */
export function buildSingboxProfileUrl(
  subURI: string,
  client: { subId?: string; name?: string } | null | undefined,
): string {
  const subUrl = buildClientSubUrl(subURI, client)
  if (!subUrl) {
    return ''
  }
  const jsonUrl = `${subUrl}?format=json`
  const fragment = encodeURIComponent(client?.name || '')
  return `sing-box://import-remote-profile?url=${encodeURIComponent(jsonUrl)}#${fragment}`
}

/**
 * Aggregates raw uplink/downlink traffic records into fixed-width time buckets.
 */
export function bucketTrafficStats(
  records: readonly { direction?: boolean; dateTime: number; traffic: number }[],
  nowMs: number,
  limitHours: number,
  buckets = 360,
): { stepTimes: number[]; uplinkData: (number | null)[]; downlinkData: (number | null)[] } {
  const oneStep = (limitHours * 3600 * 1000) / buckets
  const steps: number[] = []
  for (let i = buckets; i >= 0; i--) {
    steps.push(nowMs - oneStep * i)
  }
  const stepTimes: number[] = []
  const uplinkData: (number | null)[] = []
  const downlinkData: (number | null)[] = []

  for (let i = 1; i <= buckets; i++) {
    const start = steps[i - 1]
    const end = steps[i]
    stepTimes.push(end)
    let upSum = 0
    let upCount = 0
    let downSum = 0
    let downCount = 0
    for (const record of records) {
      const ts = record.dateTime * 1000
      if (ts > start && ts <= end) {
        if (record.direction) {
          upSum += record.traffic
          upCount++
        } else {
          downSum += record.traffic
          downCount++
        }
      }
    }
    uplinkData.push(upCount > 0 ? upSum : null)
    downlinkData.push(downCount > 0 ? downSum : null)
  }

  return { stepTimes, uplinkData, downlinkData }
}

/** Editable predefined host-to-IP row for hosts DNS servers. */
export interface DnsPredefinedRow {
  id: number
  name: string
  value: string
}

const UNSAFE_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

/**
 * Converts a DNS `predefined` map into editable table rows while filtering prototype keys.
 */
export function predefinedToRows(
  predefined: Record<string, string | string[]> | undefined,
  nextId: () => number,
): DnsPredefinedRow[] {
  if (!predefined || typeof predefined !== 'object') {
    return []
  }
  return Object.entries(predefined)
    .filter(([name]) => !UNSAFE_OBJECT_KEYS.has(name))
    .map(([name, val]) => ({
      id: nextId(),
      name,
      value: Array.isArray(val) ? val.join(', ') : String(val ?? ''),
    }))
}

/**
 * Serializes editable predefined host rows back into a plain object map.
 */
export function rowsToPredefined(
  rows: readonly { name: string; value: string }[],
): Record<string, string[]> | undefined {
  const result: Record<string, string[]> = Object.create(null) as Record<string, string[]>
  let count = 0
  for (const row of rows) {
    const key = String(row.name ?? '').trim()
    if (!key || UNSAFE_OBJECT_KEYS.has(key)) {
      continue
    }
    const addrs = String(row.value ?? '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
    result[key] = addrs
    count++
  }
  return count > 0 ? { ...result } : undefined
}

/**
 * Suggests the next unused hostname (`localhost`, `host-2`, ...) for a new predefined DNS row.
 */
export function nextUniqueHostName(rows: readonly { name: string }[]): string {
  const used = new Set(rows.map((r) => String(r.name ?? '').trim()).filter(Boolean))
  if (!used.has('localhost')) {
    return 'localhost'
  }
  let n = 2
  while (used.has(`host-${n}`)) {
    n++
  }
  return `host-${n}`
}

/**
 * Extracts PEM private key and certificate blocks from `api/keypairs` output lines.
 */
export function parseTlsPemOutput(lines: unknown): { privateKey: string[]; certificate: string[] } {
  const privateKey: string[] = []
  const certificate: string[] = []
  if (!Array.isArray(lines)) {
    return { privateKey, certificate }
  }

  let isPrivateKey = false
  let isCertificate = false
  for (const rawLine of lines) {
    const line = String(rawLine ?? '')
    if (
      line === '-----BEGIN PRIVATE KEY-----' ||
      line === '-----BEGIN EC PRIVATE KEY-----' ||
      line === '-----BEGIN RSA PRIVATE KEY-----'
    ) {
      isPrivateKey = true
      isCertificate = false
      privateKey.push(line)
    } else if (
      line === '-----END PRIVATE KEY-----' ||
      line === '-----END EC PRIVATE KEY-----' ||
      line === '-----END RSA PRIVATE KEY-----'
    ) {
      isPrivateKey = false
      privateKey.push(line)
    } else if (line === '-----BEGIN CERTIFICATE-----') {
      isCertificate = true
      isPrivateKey = false
      certificate.push(line)
    } else if (line === '-----END CERTIFICATE-----') {
      isCertificate = false
      certificate.push(line)
    } else if (isPrivateKey) {
      privateKey.push(line)
    } else if (isCertificate) {
      certificate.push(line)
    }
  }
  return { privateKey, certificate }
}

/**
 * Extracts Reality `PrivateKey` and `PublicKey` lines from `api/keypairs` output.
 */
export function parseRealityKeypair(lines: unknown): { privateKey: string; publicKey: string } {
  let privateKey = ''
  let publicKey = ''
  if (!Array.isArray(lines)) {
    return { privateKey, publicKey }
  }
  for (const rawLine of lines) {
    const line = String(rawLine ?? '')
    if (line.startsWith('PrivateKey:')) {
      privateKey = line.slice('PrivateKey:'.length).trim()
    } else if (line.startsWith('PublicKey:')) {
      publicKey = line.slice('PublicKey:'.length).trim()
    }
  }
  return { privateKey, publicKey }
}

/**
 * Resolves a relative API path against the injected panel `BASE_URL`.
 */
export function resolveApiUrl(path: string, baseUrl?: string): string {
  const base = baseUrl || './'
  const normalizedBase = base.endsWith('/') ? base : `${base}/`
  const cleanPath = path.startsWith('/') ? path.slice(1) : path
  return `${normalizedBase}${cleanPath}`
}
