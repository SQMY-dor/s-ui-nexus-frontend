import { type Dial } from './dial.ts'
import { type Listen } from './inbounds.ts'
import { type iTls, type oTls } from './tls.ts'

/**
 * Supported sing-box service type identifiers.
 */
export const SrvTypes = {
  DERP: 'derp',
  Resolved: 'resolved',
  SSMAPI: 'ssm-api',
  OCM: 'ocm',
  CCM: 'ccm',
}

/**
 * Service type string derived from {@link SrvTypes}.
 */
export type SrvType = (typeof SrvTypes)[keyof typeof SrvTypes]

interface SrvBasics extends Listen {
  id: number
  type: SrvType
  tag: string
  tls_id: number
}

/**
 * Client verification webhook configuration for a DERP service.
 */
export interface DerpVerifyClientUrl extends Dial {
  url: string
}

/**
 * Mesh peer entry for a DERP service.
 */
export interface DerpMeshPeer extends Dial {
  server?: string
  server_port?: number
  host?: string
  tls?: oTls
}

/**
 * Embedded STUN listener configuration for a DERP service.
 */
export interface DerpStun extends Partial<Listen> {
  enabled?: boolean
}

/**
 * Tailscale DERP relay service configuration.
 */
export interface DERP extends SrvBasics {
  tls: iTls
  config_path: string
  verify_client_endpoint?: string[]
  verify_client_url?: DerpVerifyClientUrl[]
  home?: string
  mesh_with?: DerpMeshPeer[]
  mesh_psk?: string
  mesh_psk_file?: string
  stun?: DerpStun
}

/**
 * Systemd-resolved compatible DNS listener service configuration.
 */
export type Resolved = SrvBasics

/**
 * Shadowsocks Server Management API service configuration.
 */
export interface SSMAPI extends SrvBasics {
  servers?: Record<string, string>
  tls?: iTls
}

/**
 * OCM service configuration.
 */
export interface OCM extends SrvBasics {
  credential_path?: string
  usages_path?: string
  users?: { name: string; token: string }[]
  headers?: Record<string, string>
  detour?: string
}

/**
 * CCM service configuration.
 */
export interface CCM extends SrvBasics {
  credential_path?: string
  usages_path?: string
  users?: { name: string; token: string }[]
  headers?: Record<string, string>
  detour?: string
}

interface InterfaceMap {
  derp: DERP
  resolved: Resolved
  'ssm-api': SSMAPI
  ocm: OCM
  ccm: CCM
}

/**
 * Union of all supported sing-box service configurations.
 */
export type Srv = InterfaceMap[keyof InterfaceMap]

const defaultValues: Record<SrvType, Srv> = {
  derp: { type: 'derp', listen: '::', listen_port: 8443, config_path: '', tls_id: 0 } as DERP,
  resolved: { type: 'resolved', listen: '::', listen_port: 53 } as Resolved,
  'ssm-api': { type: 'ssm-api', listen: '::', listen_port: 8080, tls_id: 0, servers: {} } as SSMAPI,
  ocm: {
    type: 'ocm',
    id: 0,
    tag: '',
    listen: '::',
    listen_port: 8080,
    tls_id: 0,
    credential_path: '',
    usages_path: '',
    users: [],
    headers: {},
  } as OCM,
  ccm: {
    type: 'ccm',
    id: 0,
    tag: '',
    listen: '::',
    listen_port: 8080,
    tls_id: 0,
    credential_path: '',
    usages_path: '',
    users: [],
    headers: {},
  } as CCM,
}

/**
 * Creates a cloned service object with type-specific defaults merged with optional overrides.
 */
export function createSrv<T extends Srv>(type: string, json?: Partial<T>): Srv {
  const defaults = structuredClone(defaultValues[type] ?? ({ type } as Srv))
  const defaultObject: Srv = { ...defaults, ...(json ?? {}) }
  return defaultObject
}
