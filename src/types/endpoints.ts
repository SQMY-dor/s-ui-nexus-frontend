import { type Dial } from './dial.ts'

/**
 * Supported sing-box endpoint type identifiers.
 */
export const EpTypes = {
  Wireguard: 'wireguard',
  Warp: 'warp',
  Tailscale: 'tailscale',
}

/**
 * Endpoint type string derived from {@link EpTypes}.
 */
export type EpType = (typeof EpTypes)[keyof typeof EpTypes]

interface EndpointBasics {
  id: number
  type: EpType
  tag: string
}

/**
 * WireGuard key pair stored in endpoint extension metadata.
 */
export interface WgKeyPair {
  private_key: string
  public_key: string
}

/**
 * Panel-side extension metadata attached to WireGuard and WARP endpoints.
 */
export interface EndpointExt {
  public_key?: string
  keys?: WgKeyPair[]
  device_id?: string
  license_key?: string
  license_key_set?: boolean
  [key: string]: unknown
}

/**
 * WireGuard peer definition including panel-managed routing and client export fields.
 */
export interface WgPeer {
  name?: string
  peer_mode?: 'roaming_client' | 'static_peer' | 'site_to_site'
  peer_role?: 'client' | 'fixed_node' | 'site_gateway'
  peer_key_mode?: 'generated_client' | 'existing_peer'
  remote_endpoint_mode?: 'dynamic' | 'static'
  address?: string
  port?: number
  static_remote_address?: string
  static_remote_port?: number
  public_key: string
  pre_shared_key?: string
  pre_shared_key_set?: boolean
  pre_shared_key_clear?: boolean
  allowed_ips?: string[]
  server_allowed_ips?: string[]
  runtime_allowed_ips?: string[]
  runtime_route_preset?: 'peer_addresses' | 'remote_networks' | 'custom' | 'full_tunnel'
  assigned_ipv4?: string
  assigned_ipv6?: string
  client_private_key?: string
  client_private_key_set?: boolean
  client_allowed_ips?: string[]
  client_dns?: string[]
  client_mtu?: number
  client_keepalive?: number
  client_route_preset?: 'virtual_network' | 'single_peer' | 'custom' | 'full_tunnel'
  include_ipv4?: boolean
  include_ipv6?: boolean
  persistent_keepalive_interval?: number
  remote_site_cidrs?: string[]
  local_site_cidrs?: string[]
  route_inbounds?: string[]
  reserved?: number[]
}

/**
 * WireGuard endpoint configuration.
 */
export interface WireGuard extends EndpointBasics, Dial {
  wireguard_schema?: number
  system?: boolean
  name?: string
  mtu?: number
  address: string[]
  private_key: string
  private_key_set?: boolean
  listen_port: number
  tunnel_ipv4_cidr?: string
  tunnel_ipv6_cidr?: string
  advertised_endpoint_host?: string
  advertised_endpoint_port?: number
  client_export_enabled?: boolean
  peer_to_peer_enabled?: boolean
  hub_peer_forwarding_enabled?: boolean
  default_client_allowed_ips?: string[]
  default_client_dns?: string[]
  default_client_mtu?: number
  default_client_keepalive?: number
  peers: WgPeer[]
  udp_timeout?: string
  workers?: number
  ext: EndpointExt
}

/**
 * Cloudflare WARP endpoint configuration extending {@link WireGuard}.
 */
export interface Warp extends WireGuard {
  warp_terms_accepted?: boolean
}

/**
 * Tailscale endpoint configuration.
 */
export interface Tailscale extends EndpointBasics, Dial {
  state_directory?: string
  auth_key?: string
  control_url?: string
  ephemeral?: boolean
  hostname?: string
  accept_routes?: boolean
  exit_node?: string
  exit_node_allow_lan_access?: boolean
  advertise_routes?: string[]
  advertise_exit_node?: boolean
  relay_server_port?: number
  relay_server_static_endpoints?: string[]
  system_interface?: boolean
  system_interface_name?: string
  system_interface_mtu?: number
  udp_timeout?: string
}

/**
 * Generic endpoint record supporting WireGuard, WARP, and Tailscale fields.
 */
export type Endpoint = Partial<Omit<WireGuard, 'type'>> &
  Partial<Omit<Warp, 'type'>> &
  Partial<Omit<Tailscale, 'type'>> & {
    type: EpType
    [otherProperties: string]: unknown
  }

// Create defaultValues object dynamically
const defaultValues: Record<EpType, Endpoint> = {
  wireguard: {
    type: EpTypes.Wireguard,
    wireguard_schema: 4,
    address: ['10.66.66.1/32', 'fd66:66:66::1/128'],
    tunnel_ipv4_cidr: '10.66.66.0/24',
    tunnel_ipv6_cidr: 'fd66:66:66::/64',
    advertised_endpoint_host: '',
    advertised_endpoint_port: 0,
    client_export_enabled: true,
    peer_to_peer_enabled: false,
    hub_peer_forwarding_enabled: false,
    default_client_allowed_ips: ['10.66.66.0/24', 'fd66:66:66::/64'],
    default_client_dns: [],
    default_client_mtu: 1420,
    default_client_keepalive: 25,
    system: false,
    private_key: '',
    listen_port: 0,
    peers: [],
    ext: { keys: [] },
  },
  warp: {
    type: EpTypes.Warp,
    address: [],
    private_key: '',
    listen_port: 0,
    mtu: 1280,
    system: false,
    warp_terms_accepted: false,
    peers: [
      {
        address: '',
        port: 0,
        public_key: '',
        pre_shared_key: '',
        reserved: [],
        allowed_ips: [],
      },
    ],
    ext: {},
  },
  tailscale: { type: EpTypes.Tailscale, domain_resolver: 'local' },
}

/**
 * Creates a cloned endpoint object with type-specific defaults merged with optional overrides.
 */
export function createEndpoint<T extends Endpoint>(type: string, json?: Partial<T>): Endpoint {
  const defaults = structuredClone(defaultValues[type] ?? { type })
  const defaultObject: Endpoint = { ...defaults, ...(json ?? {}) }
  return defaultObject
}
