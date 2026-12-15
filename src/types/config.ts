import { type Dial } from './dial.ts'
import { type Dns } from './dns.ts'
import { type Inbound } from './inbounds.ts'
import { type Outbound } from './outbounds.ts'

/**
 * Sing-box logging configuration.
 */
export interface Log {
  disabled?: boolean
  level?: string
  output?: string
  timestamp?: boolean
}

/**
 * Sing-box NTP time synchronization settings.
 */
export interface Ntp extends Dial {
  enabled?: boolean
  server: string
  server_port?: number
  interval?: string
}

/**
 * Sing-box top-level routing configuration.
 */
export interface Route {
  rules: RouteRule[] | RouteRuleLogical[]
  rule_set: RouteRuleSet[]
  final?: string
  auto_detect_interface?: boolean
  default_interface?: string
  default_mark?: number
  default_domain_resolver: string
}

/**
 * Single sing-box route rule entry in the core configuration.
 */
export interface RouteRule {
  inbound?: string[] | string
  ip_version?: 4 | 6
  network?: 'tcp' | 'udp' | 'icmp'
  auth_user?: string[]
  protocol?: string[] | string
  domain?: string[] | string
  domain_suffix?: string[] | string
  domain_keyword?: string[] | string
  domain_regex?: string[] | string
  source_ip_cidr?: string[] | string
  source_ip_is_private?: boolean
  ip_cidr?: string[] | string
  ip_is_private?: boolean
  source_port?: number[] | number
  source_port_range?: string[] | string
  port?: number[] | number
  port_range?: string[] | string
  clash_mode?: string
  rule_set?: string[] | string
  invert?: boolean
  outbound: string
}

/**
 * Logical route rule combining nested {@link RouteRule} entries.
 */
export interface RouteRuleLogical {
  type: 'logical'
  mode: 'and' | 'or'
  rules: RouteRule[]
  invert?: boolean
  outbound: string
}

/**
 * Route rule-set reference inside core configuration.
 */
export interface RouteRuleSet {
  type: string
  tag: string
  format: string
  path?: string
  url?: string
  download_detour?: string
  update_interval?: string
}

/**
 * Sing-box experimental features block.
 */
export interface Experimental {
  cache_file?: CacheFile
  clash_api?: ClashApi
  v2ray_api?: V2rayApi
}

/**
 * Sing-box cache file configuration.
 */
export interface CacheFile {
  enabled?: boolean
  path?: string
  cache_id?: string
  store_fakeip?: boolean
}

/**
 * Sing-box V2Ray API server configuration.
 */
export interface V2rayApi {
  listen: string
  stats: V2rayApiStats
}

/**
 * Sing-box V2Ray API traffic statistics selection.
 */
export interface V2rayApiStats {
  enabled: boolean
  inbounds: string[]
  outbounds: string[]
  users: string[]
}

/**
 * Sing-box Clash API controller configuration.
 */
export interface ClashApi {
  external_controller?: string
  external_ui?: string
  external_ui_download_url?: string
  external_ui_download_detour?: string
  secret?: string
  default_mode?: string
  access_control_allow_origin?: string[]
  access_control_allow_private_network?: boolean
}

/**
 * Root sing-box core configuration document.
 */
export interface Config {
  log: Log
  dns: Dns
  ntp?: Ntp
  inbounds: Inbound[]
  outbounds: Outbound[]
  route: Route
  experimental: Experimental
}
