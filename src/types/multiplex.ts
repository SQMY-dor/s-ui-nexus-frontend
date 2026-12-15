import { type Brutal } from './brutal.ts'

/**
 * Inbound multiplex configuration for sing-box protocols.
 */
export interface iMultiplex {
  enabled: boolean
  padding?: boolean
  brutal?: Brutal
}

/**
 * Outbound multiplex configuration extending inbound multiplex options.
 */
export interface oMultiplex extends iMultiplex {
  protocol?: 'smux' | 'yamux' | 'h2mux'
  max_connections?: number
  min_streams?: number
  max_streams?: number
}
