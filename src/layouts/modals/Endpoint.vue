<template>
  <v-dialog transition="dialog-bottom-transition" width="100%" max-width="880">
    <v-card class="sui-modal-card" :loading="loading">
      <div class="sui-modal-header">
        <div class="d-flex align-center ga-3 min-w-0">
          <v-avatar color="primary" variant="tonal" size="34" rounded="md" class="flex-shrink-0">
            <v-icon icon="mdi-vpn" size="18" />
          </v-avatar>
          <div class="text-subtitle-1 font-weight-semibold text-truncate">
            {{ $t('actions.' + title) + ' ' + $t('objects.endpoint') }}
          </div>
        </div>
        <div class="d-flex align-center ga-2 flex-shrink-0">
          <JsonObjectEditor v-model="endpoint" />
          <v-btn
            icon="mdi-close"
            variant="text"
            size="small"
            :disabled="loading"
            :aria-label="$t('actions.close')"
            @click="closeModal"
          />
        </div>
      </div>

      <v-divider />

      <div class="sui-modal-body">
        <div class="sui-section-header">
          <span>{{ $t('client.basics') }}</span>
        </div>

        <v-row class="mb-3">
          <v-col cols="12" sm="6" md="4">
            <v-select
              v-model="endpoint.type"
              hide-details
              :disabled="endpoint.id > 0"
              :label="$t('type')"
              :items="Object.keys(epTypes).map((key, index) => ({ title: key, value: Object.values(epTypes)[index] }))"
              @update:model-value="changeType"
            />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <v-text-field v-model="endpoint.tag" class="sui-mono" :label="$t('objects.tag')" hide-details />
          </v-col>
        </v-row>

        <div class="d-flex flex-column ga-3">
          <Wireguard
            v-if="endpoint.type == epTypes.Wireguard"
            :data="endpoint"
            @getWgPubKey="getWgPubKey"
            @newWgKey="newWgKey"
            @addPeer="addWgPeer"
            @delPeer="delWgPeer"
            @refreshPeerKey="refreshWgPeerKey"
          />
          <Warp v-if="endpoint.type == epTypes.Warp" :data="endpoint" />
          <TailscaleVue v-if="endpoint.type == epTypes.Tailscale" :data="endpoint" />
          <Dial :dial="endpoint" />
        </div>
      </div>

      <v-divider />

      <div class="sui-modal-actions">
        <v-btn variant="text" :disabled="loading" @click="closeModal">
          {{ $t('actions.close') }}
        </v-btn>
        <v-btn
          color="primary"
          variant="outlined"
          :loading="loading"
          :disabled="loading"
          @click="saveChanges(false)"
        >
          {{ $t('actions.save') }}
        </v-btn>
        <v-btn
          color="primary"
          variant="flat"
          :loading="loading"
          :disabled="loading"
          @click="saveChanges(true)"
        >
          {{ $t('actions.saveApply') }}
        </v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<script lang="ts">
import { EpTypes, createEndpoint } from '@/types/endpoints'
import RandomUtil from '@/plugins/randomUtil'
import Dial from '@/components/Dial.vue'
import Wireguard from '@/components/protocols/Wireguard.vue'
import Warp from '@/components/protocols/Warp.vue'
import TailscaleVue from '@/components/protocols/Tailscale.vue'
import HttpUtils from '@/plugins/httputil'
import { push } from 'notivue'
import { i18n } from '@/locales'
import Data from '@/store/modules/data'
import {
  clonePlain,
  findFreeWgIP,
  isRedactedWgSecret,
  isValidWgKey,
  parseWgKeypair,
} from './modalUtils'

export default {
  props: ['visible', 'data', 'id', 'tags', 'initialType'],
  emits: ['close'],
  data() {
    return {
      endpoint: createEndpoint('wireguard', { tag: '' }),
      title: 'add',
      tab: 't1',
      loadingCount: 0,
      typeSeq: 0,
      epTypes: EpTypes,
    }
  },
  computed: {
    loading(): boolean {
      return this.loadingCount > 0
    },
  },
  methods: {
    beginLoading() {
      this.loadingCount++
    },
    endLoading() {
      this.loadingCount = Math.max(0, this.loadingCount - 1)
    },
    async updateData(id: number) {
      this.typeSeq++
      if (id > 0) {
        const newData = this.$props.data ? JSON.parse(this.$props.data) : {}
        this.endpoint = clonePlain(createEndpoint(newData.type || 'wireguard', newData))
        this.title = 'edit'
      } else {
        this.endpoint = createEndpoint(this.$props.initialType || 'wireguard', {
          tag: '',
          listen_port: RandomUtil.randomIntRange(10000, 60000),
        })
        this.title = 'add'
        await this.changeType()
      }
      this.tab = 't1'
    },
    async changeType() {
      const seq = ++this.typeSeq
      const targetType = this.endpoint.type
      // Tag change only in add endpoint
      const tag = targetType + '-' + RandomUtil.randomSeq(3)

      // Use previous data
      let prevConfig: Record<string, any> = {}
      switch (targetType) {
        case EpTypes.Wireguard: {
          const wgKeys = await this.genWgKey()
          if (seq !== this.typeSeq || !this.$props.visible) return
          const listenPort = this.endpoint.listen_port || RandomUtil.randomIntRange(10000, 60000)
          prevConfig = {
            tag: tag,
            wireguard_schema: 4,
            listen_port: listenPort,
            address: ['10.66.66.1/32', 'fd66:66:66::1/128'],
            tunnel_ipv4_cidr: '10.66.66.0/24',
            tunnel_ipv6_cidr: 'fd66:66:66::/64',
            advertised_endpoint_host: '',
            advertised_endpoint_port: listenPort,
            client_export_enabled: true,
            peer_to_peer_enabled: false,
            hub_peer_forwarding_enabled: false,
            default_client_allowed_ips: ['10.66.66.0/24', 'fd66:66:66::/64'],
            default_client_dns: [],
            default_client_mtu: 1420,
            default_client_keepalive: 25,
            system: false,
            private_key: wgKeys.private_key,
            peers: [],
            ext: {
              public_key: wgKeys.public_key,
              keys: [],
            },
          }
          break
        }
        case EpTypes.Warp:
          prevConfig = {
            tag: tag,
            warp_terms_accepted: false,
          }
          break
        case EpTypes.Tailscale:
          prevConfig = { tag: tag }
          break
      }
      if (seq !== this.typeSeq) return
      this.endpoint = clonePlain(createEndpoint(targetType, prevConfig))
    },
    closeModal() {
      this.$emit('close')
    },
    async saveChanges(apply = true) {
      if (!this.$props.visible || this.loading) return

      // check duplicate tag
      const isDuplicatedTag = Data().checkTag('endpoint', this.endpoint.id ?? this.$props.id ?? 0, this.endpoint.tag)
      if (isDuplicatedTag) return

      // save data
      this.beginLoading()
      try {
        const success = await Data().save('endpoints', this.$props.id == 0 ? 'new' : 'edit', this.endpoint, undefined, apply)
        if (success) this.closeModal()
      } finally {
        this.endLoading()
      }
    },
    async genWgKey() {
      this.beginLoading()
      try {
        const msg = await HttpUtils.post('api/keypairs', { k: 'wireguard' })
        const result = msg.success ? parseWgKeypair(msg.obj) : { private_key: '', public_key: '' }
        if (!msg.success || !result.private_key || !result.public_key) {
          if (msg.success || !msg.msg) {
            const detail = Array.isArray(msg.obj) ? msg.obj.join(' ').trim() : String(msg.obj ?? '').trim()
            push.error({
              title: i18n.global.t('failed'),
              message: detail || i18n.global.t('failed'),
            })
          }
          return { private_key: '', public_key: '' }
        }
        return result
      } finally {
        this.endLoading()
      }
    },
    async newWgKey() {
      if (this.loading) return
      this.beginLoading()
      try {
        const newKeys = await this.genWgKey()
        if (!newKeys.private_key || !newKeys.public_key) return
        this.endpoint.private_key = newKeys.private_key
        this.endpoint.private_key_set = true
        if (!this.endpoint.ext) this.endpoint.ext = { keys: [] }
        this.endpoint.ext.public_key = newKeys.public_key
      } finally {
        this.endLoading()
      }
    },
    async getWgPubKey(private_key: string) {
      const trimmedKey = String(private_key || '').trim()
      if (!trimmedKey || isRedactedWgSecret(trimmedKey) || this.loading) return
      if (!this.endpoint.ext) this.endpoint.ext = { keys: [] }
      this.beginLoading()
      try {
        const msg = await HttpUtils.post('api/keypairs', { k: 'wireguard', o: trimmedKey })
        const derivedPub = Array.isArray(msg.obj) ? String(msg.obj[0] ?? '').trim() : ''
        if (msg.success && isValidWgKey(derivedPub)) {
          this.endpoint.ext.public_key = derivedPub
        } else if (msg.success || !msg.msg) {
          push.error({
            title: i18n.global.t('failed'),
            message: derivedPub || String(msg.obj ?? '').trim() || i18n.global.t('failed'),
          })
        }
      } finally {
        this.endLoading()
      }
    },
    async addWgPeer(kind = 'generated_client') {
      if (this.endpoint.type != EpTypes.Wireguard || this.loading) return
      if (!Array.isArray(this.endpoint.peers)) this.endpoint.peers = []
      if (!this.endpoint.ext) this.endpoint.ext = { keys: [] }
      if (!Array.isArray(this.endpoint.ext.keys)) this.endpoint.ext.keys = []
      if (kind === 'existing_peer') {
        if (!this.endpoint.peers.some((peer: any) => peer.peer_key_mode === 'generated_client')) {
          this.endpoint.client_export_enabled = false
        }
        this.endpoint.peers.push({
          name: this.$t('types.wg.peer') + ' ' + (this.endpoint.peers.length + 1),
          peer_mode: 'static_peer',
          peer_role: 'fixed_node',
          peer_key_mode: 'existing_peer',
          remote_endpoint_mode: 'dynamic',
          public_key: '',
          runtime_route_preset: 'custom',
          runtime_allowed_ips: [],
          server_allowed_ips: [],
          allowed_ips: [],
          persistent_keepalive_interval: 25,
        })
        return
      }
      this.beginLoading()
      try {
        const newKeys = await this.genWgKey()
        if (!newKeys.private_key || !newKeys.public_key) return
        this.endpoint.client_export_enabled = true
        this.endpoint.ext.keys.push(newKeys)
        const assignedIPv4 = this.findFreeIP(false)
        const assignedIPv6 = this.findFreeIP(true)
        const assignedIps = [assignedIPv4, assignedIPv6].filter(Boolean)
        this.endpoint.peers.push({
          name: this.$t('types.wg.peer') + ' ' + (this.endpoint.peers.length + 1),
          peer_mode: 'roaming_client',
          peer_role: 'client',
          peer_key_mode: 'generated_client',
          remote_endpoint_mode: 'dynamic',
          public_key: newKeys.public_key,
          client_private_key: newKeys.private_key,
          client_private_key_set: true,
          assigned_ipv4: assignedIPv4 || undefined,
          assigned_ipv6: assignedIPv6 || undefined,
          server_allowed_ips: [...assignedIps],
          allowed_ips: [...assignedIps],
          runtime_route_preset: 'peer_addresses',
          runtime_allowed_ips: [...assignedIps],
          client_route_preset: 'virtual_network',
          client_allowed_ips: [this.endpoint.tunnel_ipv4_cidr, this.endpoint.tunnel_ipv6_cidr].filter(Boolean),
          client_dns: [...(this.endpoint.default_client_dns || [])],
          client_mtu: this.endpoint.default_client_mtu || this.endpoint.mtu || 1420,
          client_keepalive: this.endpoint.default_client_keepalive || 25,
          include_ipv4: Boolean(assignedIPv4 || this.endpoint.tunnel_ipv4_cidr),
          include_ipv6: Boolean(assignedIPv6 || this.endpoint.tunnel_ipv6_cidr),
        })
      } finally {
        this.endLoading()
      }
    },
    findFreeIP(ipv6: boolean): string {
      return findFreeWgIP(this.endpoint, ipv6)
    },
    delWgPeer(index: number) {
      if (this.endpoint.type != EpTypes.Wireguard) return
      const peer = this.endpoint.peers?.[index]
      if (!peer) return
      if (Array.isArray(this.endpoint.ext?.keys) && peer.public_key) {
        this.endpoint.ext.keys = this.endpoint.ext.keys.filter((key: any) => key.public_key != peer.public_key)
      }
      this.endpoint.peers.splice(index, 1)
    },
    async refreshWgPeerKey(index: number) {
      const peer = this.endpoint.peers?.[index]
      if (!peer || this.loading) return
      this.beginLoading()
      try {
        const newKeys = await this.genWgKey()
        if (!newKeys.private_key || !newKeys.public_key) return
        if (!this.endpoint.ext) this.endpoint.ext = { keys: [] }
        if (!Array.isArray(this.endpoint.ext.keys)) this.endpoint.ext.keys = []
        const indexKeys = peer.public_key
          ? this.endpoint.ext.keys.findIndex((key: any) => key.public_key == peer.public_key)
          : -1
        this.endpoint.ext.keys[indexKeys == -1 ? this.endpoint.ext.keys.length : indexKeys] = newKeys
        peer.public_key = newKeys.public_key
        peer.client_private_key = newKeys.private_key
        peer.client_private_key_set = true
      } finally {
        this.endLoading()
      }
    },
  },
  watch: {
    visible(v) {
      if (v) {
        this.updateData(this.$props.id)
      } else {
        this.typeSeq++
        this.endpoint = createEndpoint('wireguard', { tag: '' })
      }
    },
  },
  components: { Dial, Wireguard, Warp, TailscaleVue },
}
</script>
