import { type Dial } from './dial.ts'
import { type oTls } from './tls.ts'

/**
 * Sing-box DNS section configuration.
 */
export interface Dns {
  servers: DnsServer[]
  rules: dnsRule[]
  final?: string
  strategy?: string
  disable_cache?: boolean
  disable_expire?: boolean
  independent_cache?: boolean
  cache_capacity?: number
  reverse_mapping?: boolean
  client_subnet?: string
}

/**
 * Supported sing-box DNS server type identifiers.
 */
export const DnsTypes = {
  Local: 'local',
  Hosts: 'hosts',
  TCP: 'tcp',
  UDP: 'udp',
  TLS: 'tls',
  QUIC: 'quic',
  HTTPS: 'https',
  HTTP3: 'h3',
  DHCP: 'dhcp',
  FakeIP: 'fakeip',
  Tailscale: 'tailscale',
  Resolved: 'resolved',
}

/**
 * DNS server type string derived from {@link DnsTypes}.
 */
export type DnsType = (typeof DnsTypes)[keyof typeof DnsTypes]

/**
 * Generic sing-box DNS server configuration record.
 */
export interface DnsServer extends Dial {
  type: DnsType
  tag?: string
  server?: string
  server_port?: number
  path?: string | string[]
  headers?: Record<string, string>
  tls?: oTls
  predefined?: Record<string, string | string[]>
  prefer_go?: boolean
  interface?: string
  inet4_range?: string
  inet6_range?: string
  endpoint?: string
  service?: string
  accept_default_resolvers?: boolean
  rcode?: string
  [otherProperties: string]: unknown
}

const defaultValues: Record<DnsType, DnsServer> = {
  local: { type: 'local' },
  hosts: { type: 'hosts', path: ['/etc/hosts'] },
  tcp: { type: 'tcp', server_port: 53 },
  udp: { type: 'udp', server_port: 53 },
  tls: { type: 'tls', server_port: 853, tls: {} },
  quic: { type: 'quic', server_port: 853, tls: {} },
  https: { type: 'https', server_port: 443, tls: {}, headers: {} },
  h3: { type: 'h3', server_port: 443, tls: {}, headers: {} },
  predefined: { type: 'predefined', rcode: 'NOERROR' },
  dhcp: { type: 'dhcp' },
  fakeip: { type: 'fakeip', inet4_range: '198.18.0.0/15', inet6_range: 'fc00::/18' },
  tailscale: { type: 'tailscale' },
  resolved: { type: 'resolved' },
}

/**
 * Creates a cloned DNS server object with type-specific defaults merged with optional overrides.
 */
export function createDnsServer<T extends DnsServer>(type: string, json?: Partial<T>): DnsServer {
  const defaults = structuredClone(defaultValues[type] ?? { type })
  const defaultObject: DnsServer = { ...defaults, ...(json ?? {}) }
  return defaultObject
}

interface GeneralDnsRule {
  invert: boolean
  action: 'route' | 'route-options' | 'reject' | 'predefined'
  server?: string
  strategy?: string
  disable_cache?: boolean
  rewrite_ttl?: number
  client_subnet?: string
  method?: string
  no_drop?: boolean
  rcode?: string
  answer?: string[]
  ns?: string[]
  extra?: string[]
}

/**
 * Property keys belonging to DNS rule actions rather than match criteria.
 */
export const actionDnsRuleKeys: readonly string[] = [
  'invert',
  'action',
  'server',
  'strategy',
  'disable_cache',
  'rewrite_ttl',
  'client_subnet',
  'method',
  'no_drop',
  'rcode',
  'answer',
  'ns',
  'extra',
]

/**
 * Logical DNS rule combining child rules with boolean AND/OR semantics.
 */
export interface logicalDnsRule extends GeneralDnsRule {
  type: 'logical' | 'simple'
  mode: 'and' | 'or'
  rules: dnsRule[]
}

/**
 * Standard sing-box DNS routing rule definition.
 */
export interface dnsRule extends GeneralDnsRule {
  inbound?: string[]
  ip_version?: 4 | 6
  query_type?: string
  network?: string[]
  auth_user?: string[]
  protocol?: string[]
  domain?: string[]
  domain_suffix?: string[]
  domain_keyword?: string[]
  domain_regex?: string[]
  source_ip_cidr?: string[]
  source_ip_is_private?: boolean
  ip_cidr?: string[]
  ip_is_private: boolean
  ip_accept_any: boolean
  source_port?: number[]
  source_port_range?: string[]
  port?: number[]
  port_range?: string[]
  process_name?: string[]
  process_path?: string[]
  process_path_regex?: string[]
  package_name?: string[]
  user?: string[]
  user_id?: number[]
  clash_mode?: string
  rule_set?: string[]
  rule_set_ip_cidr_match_source?: boolean
  rule_set_ip_cidr_accept_empty?: boolean
}
