import { RandomUtil } from '../plugins/randomUtil.ts'

/**
 * Subscription or external link attached to a client.
 */
export interface Link {
  type: 'local' | 'external' | 'sub'
  remark?: string
  uri: string
}

/**
 * Per-protocol credential configuration stored on a client.
 */
export interface ClientProtocolConfig {
  name?: string
  username?: string
  password?: string
  uuid?: string
  alterId?: number
  flow?: string
  auth_str?: string
  [key: string]: unknown
}

/**
 * Map of protocol keys to their credential configuration objects.
 */
export type Config = Record<string, ClientProtocolConfig>

/**
 * Panel client record with quota, expiry, links, and protocol credentials.
 */
export interface Client {
  id?: number
  enable: boolean
  name: string
  subId?: string
  config?: Config
  inbounds: number[]
  links?: Link[]
  volume: number
  expiry: number
  up: number
  down: number
  desc: string
  group: string
  delayStart?: boolean
  autoReset?: boolean
  resetDays?: number
  nextReset?: number
  totalUp?: number
  totalDown?: number
}

function defaultClient(): Client {
  return {
    enable: true,
    name: RandomUtil.randomSeq(8),
    subId: '',
    config: {},
    inbounds: [],
    links: [],
    volume: 0,
    expiry: 0,
    up: 0,
    down: 0,
    desc: '',
    group: '',
    delayStart: false,
    autoReset: false,
    resetDays: 0,
    nextReset: 0,
    totalUp: 0,
    totalDown: 0,
  }
}

/**
 * Updates the username or name property across all protocol configs in place.
 */
export function updateConfigs(configs: Config, newUserName: string): Config {
  for (const key of Object.keys(configs)) {
    const config = configs[key]
    if (!config) {
      continue
    }
    if (Object.hasOwn(config, 'name')) {
      config.name = newUserName
    } else if (Object.hasOwn(config, 'username')) {
      config.username = newUserName
    }
  }
  return configs
}

/**
 * Regenerates randomized secrets (passwords, UUIDs, auth strings) for one or all protocols.
 */
export function shuffleConfigs(configs: Config, key?: string): void {
  if (!configs) {
    return
  }
  const keys = key ? [key] : Object.keys(configs)
  keys.forEach((k) => {
    const entry = configs[k]
    if (!entry) {
      return
    }
    switch (k) {
      case 'mixed':
      case 'socks':
      case 'http':
      case 'anytls':
      case 'trojan':
      case 'naive':
      case 'hysteria2':
        entry.password = RandomUtil.randomSeq(10)
        break
      case 'shadowsocks':
        entry.password = RandomUtil.randomShadowsocksPassword(32)
        break
      case 'shadowsocks16':
        entry.password = RandomUtil.randomShadowsocksPassword(16)
        break
      case 'shadowtls':
        entry.password = RandomUtil.randomShadowsocksPassword(32)
        break
      case 'hysteria':
        entry.auth_str = RandomUtil.randomSeq(10)
        break
      case 'tuic':
        entry.password = RandomUtil.randomSeq(10)
        entry.uuid = RandomUtil.randomUUID()
        break
      case 'vmess':
      case 'vless':
        entry.uuid = RandomUtil.randomUUID()
        break
      default:
        break
    }
  })
}

/**
 * Builds a complete set of randomized per-protocol credentials for a client username.
 */
export function randomConfigs(user: string): Config {
  const mixedPassword = RandomUtil.randomSeq(10)
  const ssPassword16 = RandomUtil.randomShadowsocksPassword(16)
  const ssPassword32 = RandomUtil.randomShadowsocksPassword(32)
  const uuid = RandomUtil.randomUUID()
  return {
    mixed: {
      username: user,
      password: mixedPassword,
    },
    socks: {
      username: user,
      password: mixedPassword,
    },
    http: {
      username: user,
      password: mixedPassword,
    },
    shadowsocks: {
      name: user,
      password: ssPassword32,
    },
    shadowsocks16: {
      name: user,
      password: ssPassword16,
    },
    shadowtls: {
      name: user,
      password: ssPassword32,
    },
    vmess: {
      name: user,
      uuid,
      alterId: 0,
    },
    vless: {
      name: user,
      uuid,
      flow: 'xtls-rprx-vision',
    },
    anytls: {
      name: user,
      password: mixedPassword,
    },
    trojan: {
      name: user,
      password: mixedPassword,
    },
    naive: {
      username: user,
      password: mixedPassword,
    },
    hysteria: {
      name: user,
      auth_str: mixedPassword,
    },
    tuic: {
      name: user,
      uuid,
      password: mixedPassword,
    },
    hysteria2: {
      name: user,
      password: mixedPassword,
    },
  }
}

/**
 * Creates a client object merged with defaults and backfilled protocol configs.
 */
export function createClient<T extends Client>(json?: Partial<T>): Client {
  const base = defaultClient()
  const defaultObject: Client = {
    ...base,
    ...(json ?? {}),
    inbounds: Array.isArray(json?.inbounds) ? [...json.inbounds] : base.inbounds,
    links: Array.isArray(json?.links) ? json.links.map((link) => ({ ...link })) : base.links,
  }

  // Add missing config
  defaultObject.config = { ...randomConfigs(defaultObject.name), ...(defaultObject.config ?? {}) }

  return defaultObject
}
