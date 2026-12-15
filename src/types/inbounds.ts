import { type Dial } from './dial.ts'
import { type iMultiplex, type oMultiplex } from './multiplex.ts'
import { type iTls } from './tls.ts'
import { type Transport } from './transport.ts'

/**
 * Supported sing-box inbound protocol identifiers.
 */
export const InTypes = {
  Direct: 'direct',
  Mixed: 'mixed',
  SOCKS: 'socks',
  HTTP: 'http',
  Shadowsocks: 'shadowsocks',
  VMess: 'vmess',
  Trojan: 'trojan',
  Naive: 'naive',
  Hysteria: 'hysteria',
  ShadowTLS: 'shadowtls',
  TUIC: 'tuic',
  Hysteria2: 'hysteria2',
  VLESS: 'vless',
  AnyTls: 'anytls',
  Tun: 'tun',
  Redirect: 'redirect',
  TProxy: 'tproxy',
}

/**
 * Inbound protocol type string derived from {@link InTypes}.
 */
export type InType = (typeof InTypes)[keyof typeof InTypes]

/**
 * Client-facing server address override attached to an inbound.
 */
export interface Addr {
  server: string
  server_port: number
  tls?: boolean
  insecure?: boolean
  server_name?: string
  remark?: string
}

/**
 * Shared sing-box inbound/service listener options.
 */
export interface Listen {
  listen: string
  listen_port: number
  tcp_fast_open?: boolean
  tcp_multi_path?: boolean
  udp_fragment?: boolean
  udp_timeout?: string
  detour?: string
  disable_tcp_keep_alive?: boolean
  tcp_keep_alive?: string
  tcp_keep_alive_interval?: string
}

/**
 * Client-side outbound overrides embedded on an inbound for subscription export.
 */
export interface InboundOutJson extends Dial {
  multiplex?: Partial<oMultiplex>
  version?: '4' | '4a' | '5'
  network?: 'udp' | 'tcp'
  udp_over_tcp?: boolean | { enabled?: boolean; version?: number }
  path?: string
  headers?: Record<string, string>
  packet_encoding?: string
  security?: string
  global_padding?: boolean
  authenticated_length?: boolean
  recv_window?: number
  udp_relay_mode?: 'native' | 'quic'
  udp_over_stream?: boolean
  server_ports?: string[]
  hop_interval?: string
  idle_session_check_interval?: string
  idle_session_timeout?: string
  min_idle_session?: number
  insecure_concurrency?: number
  extra_headers?: Record<string, string>
  quic?: boolean
  quic_congestion_control?: '' | 'bbr' | 'bbr2' | 'cubic' | 'reno'
  [key: string]: unknown
}

interface InboundBasics extends Listen {
  id: number
  type: InType
  tag: string
  // Panel fields (never sent to sing-box). enable absent = on. volume is the
  // traffic cap in bytes (0 = unlimited); up/down are the counters the stats
  // flush maintains, read-only here.
  enable?: boolean
  volume?: number
  up?: number
  down?: number
  tls_id: number
  addrs?: Addr[]
  out_json?: InboundOutJson
}

interface ShadowTLSHandShake extends Dial {
  server: string
  server_port: number
}

/**
 * Direct inbound configuration.
 */
export interface Direct extends InboundBasics {
  network?: 'udp' | 'tcp'
  override_address?: string
  override_port?: number
}

/**
 * Mixed HTTP/SOCKS inbound configuration.
 */
export type Mixed = InboundBasics

/**
 * SOCKS inbound configuration.
 */
export type SOCKS = InboundBasics

/**
 * HTTP inbound configuration.
 */
export type HTTP = InboundBasics

/**
 * Shadowsocks inbound configuration.
 */
export interface Shadowsocks extends InboundBasics {
  method: string
  password: string
  network?: 'udp' | 'tcp'
  multiplex?: iMultiplex
  managed?: boolean
}

/**
 * VMess inbound configuration.
 */
export interface VMess extends InboundBasics {
  tls: iTls
  multiplex?: iMultiplex
  transport?: Partial<Transport>
}

/**
 * Trojan inbound configuration.
 */
export interface Trojan extends InboundBasics {
  tls: iTls
  fallback?: {
    server: string
    server_port: number
  }
  multiplex?: iMultiplex
  transport?: Partial<Transport>
}

/**
 * Naive inbound configuration.
 */
export interface Naive extends InboundBasics {
  tls: iTls
  quic_congestion_control?: '' | 'bbr' | 'bbr2' | 'cubic' | 'reno'
}

/**
 * Hysteria v1 inbound configuration.
 */
export interface Hysteria extends InboundBasics {
  up_mbps: number
  down_mbps: number
  obfs?: string
  recv_window_conn?: number
  recv_window_client?: number
  max_conn_client?: number
  disable_mtu_discovery?: boolean
}

/**
 * ShadowTLS inbound configuration.
 */
export interface ShadowTLS extends InboundBasics {
  version: 1 | 2 | 3
  password?: string
  handshake: ShadowTLSHandShake
  handshake_for_server_name?: Record<string, ShadowTLSHandShake>
  strict_mode?: boolean
  wildcard_sni?: string
}

/**
 * VLESS inbound configuration.
 */
export interface VLESS extends InboundBasics {
  multiplex?: iMultiplex
  transport?: Partial<Transport>
  tls: iTls
}

/**
 * AnyTLS inbound configuration.
 */
export interface AnyTls extends InboundBasics {
  padding_scheme: string[]
  tls: iTls
}

/**
 * TUIC inbound configuration.
 */
export interface TUIC extends InboundBasics {
  congestion_control: '' | 'cubic' | 'new_reno' | 'bbr'
  auth_timeout?: string
  zero_rtt_handshake?: boolean
  heartbeat?: string
}

/**
 * Hysteria2 inbound configuration.
 */
export interface Hysteria2 extends InboundBasics {
  up_mbps?: number
  down_mbps?: number
  obfs?: {
    type?: 'salamander'
    password: string
  }
  ignore_client_bandwidth?: boolean
  masquerade?:
    | string
    | {
        type: string
        directory?: string
        url?: string
        rewrite_host?: boolean
        status_code?: number
        headers?: Record<string, string>
        content?: string
      }
  brutal_debug?: boolean
}

/**
 * TUN inbound configuration.
 */
export interface Tun extends InboundBasics {
  interface_name?: string
  address?: string[]
  mtu?: number
  endpoint_independent_nat?: boolean
  udp_timeout?: string
  stack?: string
  auto_route?: boolean
  strict_route?: boolean
  auto_redirect?: boolean
  exclude_mptcp?: boolean
  auto_redirect_iproute2_fallback_rule_index?: number
  // auto_redirect_input_mark?: string
  // auto_redirect_output_mark?: string
  // route_address?: string[]
  // route_exclude_address?: string[]
  // include_interface?: string[]
  // exclude_interface?: string[]
  // include_uid?: string[]
  // include_uid_range?: string[]
  // exclude_uid?: number[]
  // exclude_uid_range?: string[]
  // include_android_user?: number[]
  // include_package?: string[]
  // exclude_package?: string[]
}

/**
 * Redirect inbound configuration.
 */
export type Redirect = InboundBasics

/**
 * TProxy inbound configuration.
 */
export interface TProxy extends InboundBasics {
  network?: 'udp' | 'tcp'
}

// Create interfaces dynamically based on InTypes keys
interface InterfaceMap {
  direct: Direct
  mixed: Mixed
  socks: SOCKS
  http: HTTP
  shadowsocks: Shadowsocks
  vmess: VMess
  trojan: Trojan
  naive: Naive
  hysteria: Hysteria
  shadowtls: ShadowTLS
  tuic: TUIC
  hysteria2: Hysteria2
  vless: VLESS
  anytls: AnyTls
  tun: Tun
  redirect: Redirect
  tproxy: TProxy
}

/**
 * Union of all supported sing-box inbound configurations.
 */
export type Inbound = InterfaceMap[keyof InterfaceMap]

// Create defaultValues object dynamically
const defaultValues: Record<InType, Inbound> = {
  direct: { type: InTypes.Direct } as Direct,
  mixed: { type: InTypes.Mixed } as Mixed,
  socks: { type: InTypes.SOCKS } as SOCKS,
  http: { type: InTypes.HTTP, tls_id: 0 } as HTTP,
  shadowsocks: { type: InTypes.Shadowsocks, method: 'none' } as Shadowsocks,
  vmess: { type: InTypes.VMess, tls_id: 0, transport: {} } as VMess,
  trojan: { type: InTypes.Trojan, tls_id: 0, transport: {} } as Trojan,
  naive: { type: InTypes.Naive, tls_id: 0 } as Naive,
  hysteria: { type: InTypes.Hysteria, up_mbps: 100, down_mbps: 100, tls_id: 0 } as Hysteria,
  shadowtls: {
    type: InTypes.ShadowTLS,
    version: 3,
    handshake: {} as ShadowTLSHandShake,
    handshake_for_server_name: {},
  } as ShadowTLS,
  tuic: { type: InTypes.TUIC, congestion_control: 'cubic', tls_id: 0 } as TUIC,
  hysteria2: { type: InTypes.Hysteria2, tls_id: 0 } as Hysteria2,
  vless: { type: InTypes.VLESS, tls_id: 0, transport: {} } as VLESS,
  anytls: {
    type: InTypes.AnyTls,
    tls_id: 0,
    padding_scheme: [
      'stop=8',
      '0=30-30',
      '1=100-400',
      '2=400-500,c,500-1000,c,500-1000,c,500-1000,c,500-1000',
      '3=9-9,500-1000',
      '4=500-1000',
      '5=500-1000',
      '6=500-1000',
      '7=500-1000',
    ],
  } as AnyTls,
  tun: {
    type: InTypes.Tun,
    mtu: 9000,
    stack: 'system',
    udp_timeout: '5m',
    auto_route: false,
  } as Tun,
  redirect: { type: InTypes.Redirect } as Redirect,
  tproxy: { type: InTypes.TProxy } as TProxy,
}

/**
 * Creates a cloned inbound object with type-specific defaults merged with optional overrides.
 */
export function createInbound<T extends Inbound>(type: InType, json?: Partial<T>): Inbound {
  const defaults = structuredClone(defaultValues[type] ?? ({ type } as Inbound))
  const defaultObject: Inbound = { ...defaults, ...(json ?? {}) }
  return defaultObject
}
