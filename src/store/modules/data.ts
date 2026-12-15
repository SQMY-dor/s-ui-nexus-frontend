import { defineStore } from 'pinia'
import { push } from 'notivue'
import { ref } from 'vue'
import { getStorageItem } from '@/composables/useStorage'
import { i18n } from '@/locales'
import { type Node, type NodeStatus } from '@/plugins/cluster'
import { HttpUtils } from '@/plugins/httputil'
import { type Client } from '@/types/clients'
import { type Config } from '@/types/config'
import { type Endpoint } from '@/types/endpoints'
import { type Inbound } from '@/types/inbounds'
import { type Outbound } from '@/types/outbounds'
import { type Srv } from '@/types/services'
import { type tls } from '@/types/tls'

const RELOAD_ITEMS_KEY = 'reloadItems'

/**
 * Active online tag and user counts returned by `api/load`.
 */
export interface OnlineStats {
  inbound: string[]
  outbound: string[]
  user: string[]
}

/**
 * Inbound row returned by the panel API, optionally annotated with cluster replica metadata.
 */
export type InboundRecord = Inbound & {
  node_id?: number | null
  users?: string[]
}

/**
 * Payload envelope returned by `api/load`, `api/save`, and `api/nodes`.
 */
export interface LoadPayload {
  lastUpdate?: number
  lastLog?: string
  coreApplying?: boolean
  subURI?: string
  enableTraffic?: boolean
  onlines?: OnlineStats
  config?: Partial<Config>
  clients?: Client[]
  inbounds?: InboundRecord[]
  outbounds?: Outbound[]
  services?: Srv[]
  endpoints?: Endpoint[]
  tls?: tls[]
  nodes?: Node[]
  nodesStatus?: Record<string, NodeStatus>
}

function readStoredReloadItems(): string[] {
  const raw = getStorageItem(RELOAD_ITEMS_KEY, '').trim()
  if (raw === '') {
    return []
  }
  if (raw.startsWith('[') || raw.startsWith('{')) {
    try {
      const parsed: unknown = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item): item is string => typeof item === 'string' && item.trim().length > 0,
        )
      }
      return []
    } catch {
      return []
    }
  }
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter((item) => /^[a-zA-Z0-9_-]+$/.test(item))
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/**
 * Central Pinia setup store holding panel configuration, inventory, online stats,
 * and cluster node status snapshots.
 */
export const useDataStore = defineStore('data', () => {
  const lastLoad = ref<number>(0)
  const lastCoreError = ref<string>('')
  const saveRevision = ref<number>(0)
  const pendingSaves = ref<number>(0)
  const loadingData = ref<boolean>(false)
  const loadSeq = ref<number>(0)
  const reloadItems = ref<string[]>(readStoredReloadItems())
  const subURI = ref<string>('')
  const enableTraffic = ref<boolean>(false)
  const onlines = ref<OnlineStats>({ inbound: [], outbound: [], user: [] })
  const config = ref<Partial<Config>>({})
  const inbounds = ref<InboundRecord[]>([])
  const outbounds = ref<Outbound[]>([])
  const services = ref<Srv[]>([])
  const endpoints = ref<Endpoint[]>([])
  const clients = ref<Client[]>([])
  const tlsConfigs = ref<tls[]>([])
  // Cluster (s-ui-nexus): node list and the live heartbeat snapshot that
  // rides on every load poll (keyed by node id).
  const nodes = ref<Node[]>([])
  const nodesStatus = ref<Record<string, NodeStatus>>({})

  function resetSession(): void {
    loadSeq.value++
    lastLoad.value = 0
    lastCoreError.value = ''
    subURI.value = ''
    enableTraffic.value = false
    onlines.value = { inbound: [], outbound: [], user: [] }
    config.value = {}
    inbounds.value = []
    outbounds.value = []
    services.value = []
    endpoints.value = []
    clients.value = []
    tlsConfigs.value = []
    nodes.value = []
    nodesStatus.value = {}
  }

  function setNewData(data: unknown): void {
    if (!isRecord(data)) {
      return
    }
    const payload = data as LoadPayload
    if (Object.hasOwn(payload, 'subURI')) {
      subURI.value = typeof payload.subURI === 'string' ? payload.subURI : ''
    }
    if (Object.hasOwn(payload, 'enableTraffic')) {
      enableTraffic.value = payload.enableTraffic === true
    }
    if (Object.hasOwn(payload, 'config')) {
      config.value = isRecord(payload.config) ? (payload.config as Partial<Config>) : {}
    }
    if (Object.hasOwn(payload, 'clients')) {
      clients.value = Array.isArray(payload.clients) ? payload.clients : []
    }
    if (Object.hasOwn(payload, 'inbounds')) {
      inbounds.value = Array.isArray(payload.inbounds) ? payload.inbounds : []
    }
    if (Object.hasOwn(payload, 'outbounds')) {
      outbounds.value = Array.isArray(payload.outbounds) ? payload.outbounds : []
    }
    if (Object.hasOwn(payload, 'services')) {
      services.value = Array.isArray(payload.services) ? payload.services : []
    }
    if (Object.hasOwn(payload, 'endpoints')) {
      endpoints.value = Array.isArray(payload.endpoints) ? payload.endpoints : []
    }
    if (Object.hasOwn(payload, 'tls')) {
      tlsConfigs.value = Array.isArray(payload.tls) ? payload.tls : []
    }
    if (Object.hasOwn(payload, 'nodes')) {
      nodes.value = Array.isArray(payload.nodes) ? payload.nodes : []
    }
  }

  async function loadData(signal?: AbortSignal): Promise<void> {
    if (pendingSaves.value > 0 || loadingData.value) {
      return
    }
    const revision = saveRevision.value
    const seq = ++loadSeq.value
    loadingData.value = true
    try {
      const msg = await HttpUtils.get<LoadPayload>(
        'api/load',
        lastLoad.value > 0 ? { lu: lastLoad.value } : {},
        signal ? { signal } : {},
      )
      if (
        msg.success &&
        seq === loadSeq.value &&
        revision === saveRevision.value &&
        pendingSaves.value === 0
      ) {
        const payload: LoadPayload = isRecord(msg.obj) ? (msg.obj as LoadPayload) : {}
        const nextCursor = Number(payload.lastUpdate)
        if (Number.isFinite(nextCursor) && nextCursor >= 0) {
          lastLoad.value = nextCursor
        }
        if (Object.hasOwn(payload, 'nodesStatus')) {
          nodesStatus.value = isRecord(payload.nodesStatus)
            ? (payload.nodesStatus as Record<string, NodeStatus>)
            : {}
        }
        if (Object.hasOwn(payload, 'onlines')) {
          onlines.value = isRecord(payload.onlines)
            ? (payload.onlines as OnlineStats)
            : { inbound: [], outbound: [], user: [] }
        }
        if (payload.lastLog && !payload.coreApplying && payload.lastLog !== lastCoreError.value) {
          lastCoreError.value = payload.lastLog
          push.error({
            title: i18n.global.t('error.core'),
            duration: 5000,
            message: payload.lastLog,
          })
        } else if (!payload.lastLog && !payload.coreApplying) {
          lastCoreError.value = ''
        }

        if (Object.hasOwn(payload, 'config')) {
          setNewData(payload)
        }
      }
    } finally {
      loadingData.value = false
    }
  }

  async function loadNodes(signal?: AbortSignal): Promise<Node[]> {
    const msg = await HttpUtils.get<LoadPayload>('api/nodes', {}, signal ? { signal } : {})
    if (msg.success && msg.obj) {
      setNewData(msg.obj)
    }
    return nodes.value
  }

  async function loadInbounds(ids: number[], signal?: AbortSignal): Promise<Inbound[]> {
    const options = ids.length > 0 ? { id: ids.join(',') } : {}
    const msg = await HttpUtils.get<{ inbounds?: Inbound[] }>(
      'api/inbounds',
      options,
      signal ? { signal } : {},
    )
    if (msg.success && isRecord(msg.obj) && Array.isArray(msg.obj.inbounds)) {
      return msg.obj.inbounds as Inbound[]
    }
    return []
  }

  async function loadClients(id: number, signal?: AbortSignal): Promise<Client> {
    const options = id > 0 ? { id } : {}
    const msg = await HttpUtils.get<{ clients?: Client[] }>(
      'api/clients',
      options,
      signal ? { signal } : {},
    )
    if (msg.success && isRecord(msg.obj) && Array.isArray(msg.obj.clients)) {
      return (msg.obj.clients[0] ?? {}) as Client
    }
    return {} as Client
  }

  async function save(
    object: string,
    action: string,
    data: unknown,
    initUsers?: number[],
    apply = true,
  ): Promise<boolean> {
    const postData = {
      object,
      action,
      data: JSON.stringify(data, null, 2),
      initUsers: initUsers?.join(',') ?? undefined,
      apply,
    }
    saveRevision.value++
    pendingSaves.value++
    try {
      const msg = await HttpUtils.post<LoadPayload>('api/save', postData)
      if (msg.success) {
        const objectName = ['tls', 'config'].includes(object)
          ? object
          : object.substring(0, object.length - 1)
        push.success({
          title: i18n.global.t('success'),
          duration: 5000,
          message:
            i18n.global.t('actions.' + action) + ' ' + i18n.global.t('objects.' + objectName),
        })
        setNewData(msg.obj)
        if (msg.warning) {
          lastLoad.value = 0
        }
      }
      return msg.success
    } finally {
      pendingSaves.value--
      saveRevision.value++
    }
  }

  // Check duplicate client name
  function checkClientName(id: number, newName: string): boolean {
    const oldName = id > 0 ? (clients.value.findLast((i) => i.id === id)?.name ?? null) : null
    if (newName !== oldName && clients.value.findIndex((c) => c.name === newName) !== -1) {
      push.error({
        message: i18n.global.t('error.dplData') + ': ' + i18n.global.t('client.name'),
      })
      return true
    }
    return false
  }

  // Check bulk client names
  function checkBulkClientNames(names: string[]): boolean {
    const newNames = new Set(names)
    const oldNames = new Set(clients.value.map((c) => c.name))
    const allNames = new Set([...oldNames, ...newNames])
    if (newNames.size !== names.length || oldNames.size + newNames.size !== allNames.size) {
      push.error({
        message: i18n.global.t('error.dplData') + ': ' + i18n.global.t('client.name'),
      })
      return true
    }
    return false
  }

  // Check duplicate tag
  function checkTag(object: string, id: number, tag: string): boolean {
    let objects: readonly { id?: number; tag?: string }[]
    switch (object) {
      case 'inbound':
        objects = inbounds.value
        break
      case 'outbound':
        objects = outbounds.value
        break
      case 'service':
        objects = services.value
        break
      case 'endpoint':
        objects = endpoints.value
        break
      default:
        return false
    }
    const normalizedTag = String(tag || '').trim()
    const duplicateInObject = objects.some((item) => item.id !== id && item.tag === normalizedTag)
    const duplicateAcrossEgress =
      object === 'endpoint'
        ? outbounds.value.some((item) => item.tag === normalizedTag)
        : object === 'outbound'
          ? endpoints.value.some((item) => item.tag === normalizedTag)
          : false
    if (duplicateInObject || duplicateAcrossEgress) {
      push.error({
        message: i18n.global.t('error.dplData') + ': ' + i18n.global.t('objects.tag'),
      })
      return true
    }
    return false
  }

  return {
    lastLoad,
    lastCoreError,
    saveRevision,
    pendingSaves,
    loadingData,
    loadSeq,
    reloadItems,
    subURI,
    enableTraffic,
    onlines,
    config,
    inbounds,
    outbounds,
    services,
    endpoints,
    clients,
    tlsConfigs,
    nodes,
    nodesStatus,
    resetSession,
    loadData,
    setNewData,
    loadNodes,
    loadInbounds,
    loadClients,
    save,
    checkClientName,
    checkBulkClientNames,
    checkTag,
  }
})
