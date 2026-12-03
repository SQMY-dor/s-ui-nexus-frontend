import HttpUtils from '@/plugins/httputil'
import { defineStore } from 'pinia'
import { push } from 'notivue'
import { i18n } from '@/locales'
import { Inbound } from '@/types/inbounds'
import { Client } from '@/types/clients'
import type { Node, NodeStatus } from '@/plugins/cluster'

function readStoredReloadItems(): string[] {
  try {
    const raw = localStorage.getItem('reloadItems')
    if (!raw) return []
    return raw.split(',').filter(Boolean)
  } catch {
    return []
  }
}

const Data = defineStore('Data', {
  state: () => ({
    lastLoad: 0,
    lastCoreError: '',
    saveRevision: 0,
    pendingSaves: 0,
    loadingData: false,
    loadSeq: 0,
    reloadItems: readStoredReloadItems(),
    subURI: '',
    enableTraffic: false,
    onlines: { inbound: <string[]>[], outbound: <string[]>[], user: <string[]>[] },
    config: <any>{},
    inbounds: <any[]>[],
    outbounds: <any[]>[],
    services: <any[]>[],
    endpoints: <any[]>[],
    clients: <any[]>[],
    tlsConfigs: <any[]>[],
    // Cluster (s-ui-nexus): node list and the live heartbeat snapshot that
    // rides on every load poll (keyed by node id).
    nodes: <Node[]>[],
    nodesStatus: <Record<string, NodeStatus>>{},
  }),
  actions: {
    resetSession() {
      this.loadSeq++
      this.lastLoad = 0
      this.lastCoreError = ''
      this.subURI = ''
      this.enableTraffic = false
      this.onlines = { inbound: [], outbound: [], user: [] }
      this.config = {}
      this.inbounds = []
      this.outbounds = []
      this.services = []
      this.endpoints = []
      this.clients = []
      this.tlsConfigs = []
      this.nodes = []
      this.nodesStatus = {}
    },
    async loadData() {
      if (this.pendingSaves || this.loadingData) return
      const revision = this.saveRevision
      const seq = ++this.loadSeq
      this.loadingData = true
      try {
        const msg = await HttpUtils.get('api/load', this.lastLoad > 0 ? { lu: this.lastLoad } : {})
        if (msg.success && seq === this.loadSeq && revision === this.saveRevision && !this.pendingSaves) {
          const payload = msg.obj && typeof msg.obj === 'object' ? msg.obj : {}
          const nextCursor = Number(payload.lastUpdate)
          if (Number.isFinite(nextCursor) && nextCursor >= 0) this.lastLoad = nextCursor
          if (Object.hasOwn(payload, 'nodesStatus')) this.nodesStatus = payload.nodesStatus ?? {}
          if (Object.hasOwn(payload, 'onlines')) this.onlines = payload.onlines ?? { inbound: [], outbound: [], user: [] }
          if (payload.lastLog && !payload.coreApplying && payload.lastLog !== this.lastCoreError) {
            this.lastCoreError = payload.lastLog
            push.error({
              title: i18n.global.t('error.core'),
              duration: 5000,
              message: payload.lastLog,
            })
          } else if (!payload.lastLog && !payload.coreApplying) {
            this.lastCoreError = ''
          }

          if (Object.hasOwn(payload, 'config')) {
            this.setNewData(payload)
          }
        }
      } finally {
        this.loadingData = false
      }
    },
    setNewData(data: any) {
      if (!data || typeof data !== 'object') return
      if (Object.hasOwn(data, 'subURI')) this.subURI = data.subURI ?? ''
      if (Object.hasOwn(data, 'enableTraffic')) this.enableTraffic = data.enableTraffic === true
      if (Object.hasOwn(data, 'config')) this.config = data.config ?? {}
      if (Object.hasOwn(data, 'clients')) this.clients = data.clients ?? []
      if (Object.hasOwn(data, 'inbounds')) this.inbounds = data.inbounds ?? []
      if (Object.hasOwn(data, 'outbounds')) this.outbounds = data.outbounds ?? []
      if (Object.hasOwn(data, 'services')) this.services = data.services ?? []
      if (Object.hasOwn(data, 'endpoints')) this.endpoints = data.endpoints ?? []
      if (Object.hasOwn(data, 'tls')) this.tlsConfigs = data.tls ?? []
      if (Object.hasOwn(data, 'nodes')) this.nodes = data.nodes ?? []
    },
    async loadNodes(): Promise<Node[]> {
      const msg = await HttpUtils.get('api/nodes')
      if (msg.success && msg.obj) this.setNewData(msg.obj)
      return this.nodes
    },
    async loadInbounds(ids: number[]): Promise<Inbound[]> {
      const options = ids.length > 0 ? { id: ids.join(',') } : {}
      const msg = await HttpUtils.get('api/inbounds', options)
      if (msg.success && Array.isArray(msg.obj?.inbounds)) {
        return msg.obj.inbounds
      }
      return <Inbound[]>[]
    },
    async loadClients(id: number): Promise<Client> {
      const options = id > 0 ? { id: id } : {}
      const msg = await HttpUtils.get('api/clients', options)
      if (msg.success && Array.isArray(msg.obj?.clients)) {
        return <Client>(msg.obj.clients[0] ?? {})
      }
      return <Client>{}
    },
    async save (object: string, action: string, data: any, initUsers?: number[], apply = true): Promise<boolean> {
      const postData = {
        object: object,
        action: action,
        data: JSON.stringify(data, null, 2),
        initUsers: initUsers?.join(',') ?? undefined,
        apply: apply,
      }
      this.saveRevision++
      this.pendingSaves++
      try {
        const msg = await HttpUtils.post('api/save', postData)
        if (msg.success) {
          const objectName = ['tls', 'config'].includes(object) ? object : object.substring(0, object.length - 1)
          push.success({
            title: i18n.global.t('success'),
            duration: 5000,
            message: i18n.global.t('actions.' + action) + " " + i18n.global.t('objects.' + objectName)
          })
          this.setNewData(msg.obj)
          if (msg.warning) this.lastLoad = 0
        }
        return msg.success
      } finally {
        this.pendingSaves--
        this.saveRevision++
      }
    },
    // Check duplicate client name
    checkClientName (id: number, newName: string): boolean {
      const oldName = id > 0 ? this.clients.findLast((i: any) => i.id == id)?.name : null
      if (newName != oldName && this.clients.findIndex((c: any) => c.name == newName) != -1) {
        push.error({
          message: i18n.global.t('error.dplData') + ": " + i18n.global.t('client.name')
        })
        return true
      }
      return false
    },
    // Check bulk client names
    checkBulkClientNames (names: string[]): boolean {
      const newNames = new Set(names)
      const oldNames = new Set(this.clients.map((c: any) => c.name))
      const allNames = new Set([...oldNames, ...newNames])
      if (newNames.size != names.length || oldNames.size + newNames.size != allNames.size) {
        push.error({
          message: i18n.global.t('error.dplData') + ": " + i18n.global.t('client.name')
        })
        return true
      }
      return false
    },
    // check duplicate tag
    checkTag (object: string, id: number, tag: string): boolean {
      let objects: any[]
      switch (object) {
        case 'inbound':
          objects = this.inbounds
          break
        case 'outbound':
          objects = this.outbounds
          break
        case 'service':
          objects = this.services
          break
        case 'endpoint':
          objects = this.endpoints
          break
        default:
          return false
      }
      const normalizedTag = String(tag || '').trim()
      const duplicateInObject = objects.some((item: any) => item.id != id && item.tag == normalizedTag)
      const duplicateAcrossEgress = object === 'endpoint'
        ? this.outbounds.some((item: any) => item.tag == normalizedTag)
        : object === 'outbound'
          ? this.endpoints.some((item: any) => item.tag == normalizedTag)
          : false
      if (duplicateInObject || duplicateAcrossEgress) {
        push.error({
          message: i18n.global.t('error.dplData') + ": " + i18n.global.t('objects.tag')
        })
        return true
      }
      return false
    },
  }
})

export default Data
