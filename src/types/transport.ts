/**
 * Supported sing-box V2Ray transport type identifiers.
 */
export const TrspTypes = {
  HTTP: 'http',
  WebSocket: 'ws',
  QUIC: 'quic',
  gRPC: 'grpc',
  HTTPUpgrade: 'httpupgrade',
}

/**
 * Transport type string union derived from {@link TrspTypes}.
 */
export type TrspType = (typeof TrspTypes)[keyof typeof TrspTypes]

/**
 * Union of all supported sing-box transport configurations.
 */
export type Transport = HTTP | WebSocket | QUIC | gRPC | HTTPUpgrade

interface TransportBasics {
  type: TrspType
}

/**
 * HTTP transport configuration.
 */
export interface HTTP extends TransportBasics {
  host?: string[]
  path?: string
  method?: string
  headers?: Record<string, string | undefined>
  idle_timeout?: string
  ping_timeout?: string
}

/**
 * WebSocket transport configuration.
 */
export interface WebSocket extends TransportBasics {
  path: string
  headers?: {
    Host?: string
    [key: string]: string | undefined
  }
  max_early_data?: number
  early_data_header_name?: string
}

/**
 * QUIC transport configuration.
 */
export type QUIC = TransportBasics

/**
 * gRPC transport configuration.
 */
export interface gRPC extends TransportBasics {
  service_name?: string
  idle_timeout?: string
  ping_timeout?: string
  permit_without_stream?: boolean
}

/**
 * HTTPUpgrade transport configuration.
 */
export interface HTTPUpgrade extends TransportBasics {
  host?: string
  path?: string
  headers?: Record<string, string | undefined>
}
