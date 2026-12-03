<template>
  <v-alert type="info" variant="tonal" class="my-3" :text="$t('types.wg.endpointHelp')" />

  <v-card variant="outlined" class="mb-3">
    <v-card-title>{{ $t('types.wg.serverSection') }}</v-card-title>
    <v-card-text>
      <v-row>
        <v-col cols="12" md="8">
          <v-text-field
            v-model="privateKeyValue"
            :type="showPrivateKey && canCopy(data?.private_key) ? 'text' : 'password'"
            :label="$t('types.wg.serverPrivateKey')"
            :placeholder="privateKeyIsRedacted ? $t('types.wg.secretRedacted') : ''"
            :hint="privateKeyIsRedacted ? $t('types.wg.secretRedacted') : $t('types.wg.privateKeyExportHint')"
            persistent-hint
          >
            <template #append-inner>
              <v-btn
                v-if="canCopy(data?.private_key)"
                type="button"
                :icon="showPrivateKey ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
                size="small"
                variant="text"
                :aria-label="showPrivateKey ? $t('ui.hidePassword') : $t('ui.showPassword')"
                :aria-pressed="showPrivateKey"
                @click.stop="showPrivateKey = !showPrivateKey"
              />
              <v-btn
                icon="mdi-content-copy"
                size="small"
                variant="text"
                :disabled="!canCopy(data?.private_key) && !(data?.id && data?.private_key_set)"
                :title="$t('types.wg.copySecret')"
                @click.stop="copyPrivateKey"
              />
              <v-btn
                icon="mdi-key-star"
                size="small"
                variant="text"
                :title="$t(canCopy(data?.private_key) || privateKeyIsRedacted ? 'types.wg.regenerateKeyPair' : 'types.wg.generateKeyPair')"
                @click.stop="newKey"
              />
            </template>
          </v-text-field>
        </v-col>
        <v-col cols="12" md="8">
          <v-text-field v-model="publicKey" readonly :label="$t('types.wg.serverPublicKey')">
            <template #append-inner>
              <v-btn icon="mdi-content-copy" size="small" variant="text" :disabled="!publicKey" :title="$t('types.wg.copySecret')" @click.stop="copySecret(publicKey)" />
              <v-btn icon="mdi-refresh" size="small" variant="text" :disabled="!canCopy(data?.private_key)" :title="$t('types.wg.regenerateKeyPair')" @click.stop="getWgPubKey" />
            </template>
          </v-text-field>
        </v-col>
        <v-col cols="12" md="6"><v-text-field v-model="serverIPv4" :label="$t('types.wg.serverIpv4')" hint="/32" persistent-hint /></v-col>
        <v-col cols="12" md="6"><v-text-field v-model="serverIPv6" :label="$t('types.wg.serverIpv6')" hint="/128" persistent-hint /></v-col>
        <v-col cols="12" md="6"><v-text-field v-model="data.tunnel_ipv4_cidr" :label="$t('types.wg.tunnelIpv4')" :hint="$t('types.wg.tunnelOptional')" persistent-hint /></v-col>
        <v-col cols="12" md="6"><v-text-field v-model="data.tunnel_ipv6_cidr" :label="$t('types.wg.tunnelIpv6')" :hint="$t('types.wg.tunnelOptional')" persistent-hint /></v-col>
        <v-col cols="12" sm="6" md="4"><v-switch v-model="listenEnabled" color="primary" :label="$t('types.wg.listenEnabled')" /></v-col>
        <v-col v-if="listenEnabled" cols="12" sm="6" md="4"><v-text-field v-model.number="data.listen_port" :label="$t('types.wg.listenPort')" type="number" min="1" max="65535" /></v-col>
        <v-col cols="12" sm="6" md="4"><v-text-field v-model.number="data.mtu" label="MTU" type="number" min="576" /></v-col>
        <v-col cols="12" sm="6" md="4"><v-text-field v-model.number="udpTimeout" :label="$t('types.wg.udpTimeout')" type="number" min="0" :suffix="$t('date.m')" /></v-col>
      </v-row>
    </v-card-text>
  </v-card>

  <v-card variant="outlined" class="mb-3">
    <v-card-title class="d-flex align-center flex-wrap ga-2">
      <span>{{ $t('types.wg.clientExportSection') }}</span>
      <v-spacer />
      <v-switch v-model="clientExportEnabled" color="primary" hide-details class="flex-shrink-0" :label="$t('types.wg.clientExportEnabled')" />
    </v-card-title>
    <v-card-text v-if="clientExportEnabled">
      <v-alert type="warning" variant="tonal" class="mb-3" :text="$t('types.wg.advertisedEndpointHelp')" />
      <v-row>
        <v-col cols="12" md="8"><v-text-field v-model="data.advertised_endpoint_host" :label="$t('types.wg.advertisedHost')" /></v-col>
        <v-col cols="12" md="4"><v-text-field v-model.number="advertisedPort" :label="$t('types.wg.advertisedPort')" type="number" min="1" max="65535" /></v-col>
        <v-col cols="12"><v-text-field v-model="defaultClientAllowed" :label="$t('types.wg.defaultClientAllowed')" :hint="$t('commaSeparated')" persistent-hint /></v-col>
        <v-col cols="12" md="6"><v-text-field v-model="defaultClientDns" :label="$t('types.wg.defaultClientDns')" :hint="$t('commaSeparated')" persistent-hint /></v-col>
        <v-col cols="12" sm="6" md="3"><v-text-field v-model.number="defaultClientMtu" :label="$t('types.wg.clientMtu')" type="number" min="576" /></v-col>
        <v-col cols="12" sm="6" md="3"><v-text-field v-model.number="defaultClientKeepalive" :label="$t('types.wg.clientKeepalive')" type="number" min="0" :suffix="$t('date.s')" /></v-col>
      </v-row>
    </v-card-text>
  </v-card>

  <v-card variant="outlined" class="mb-3">
    <v-card-title>{{ $t('types.wg.runtimeSection') }}</v-card-title>
    <v-card-text>
      <v-row>
        <v-col cols="12" md="6"><v-switch v-model="hubPeerForwarding" color="primary" :label="$t('types.wg.peerToPeer')" :hint="$t('types.wg.peerToPeerHelp')" persistent-hint /></v-col>
        <v-col cols="12" md="6"><v-switch v-model="systemEnabled" color="primary" :label="$t('types.wg.sysIf')" /></v-col>
        <v-col cols="12" md="6" v-if="systemEnabled"><v-text-field v-model="interfaceName" :label="$t('types.wg.ifName')" /></v-col>
        <v-col cols="12" v-if="systemEnabled"><v-alert type="warning" variant="tonal" :text="$t('types.wg.systemHelp')" /></v-col>
      </v-row>
    </v-card-text>
  </v-card>

  <v-card variant="outlined" v-if="data">
    <v-card-title class="d-flex align-center flex-wrap ga-2">
      {{ $t('types.wg.peers') }}
      <v-spacer />
      <v-menu>
        <template #activator="{ props }">
          <v-btn v-bind="props" color="primary" variant="tonal" prepend-icon="mdi-plus">{{ $t('actions.add') }}</v-btn>
        </template>
        <v-list>
          <v-list-item prepend-icon="mdi-laptop" :title="$t('types.wg.addGeneratedClient')" :subtitle="$t('types.wg.addGeneratedClientHelp')" @click="addPeer('generated_client')" />
          <v-list-item prepend-icon="mdi-server-network" :title="$t('types.wg.addExistingPeer')" :subtitle="$t('types.wg.addExistingPeerHelp')" @click="addPeer('existing_peer')" />
        </v-list>
      </v-menu>
    </v-card-title>
    <v-card-text>
      <v-alert v-if="peers.length === 0" type="info" variant="tonal" :text="$t('types.wg.noPeers')" />
      <v-card v-for="(peer, index) in peers" :key="peerKey(peer, Number(index))" variant="tonal" class="mb-3">
        <v-card-title class="d-flex align-center">
          <span class="text-truncate">{{ peer.name || ($t('types.wg.peer') + ' ' + (Number(index) + 1)) }}</span>
          <v-spacer />
          <v-btn icon="mdi-delete-outline" color="error" variant="text" @click="delPeer(Number(index))" />
        </v-card-title>
        <v-card-text><Peer :data="peer" :endpoint="data" :ext="data.ext" :index="Number(index)" @refreshPeerKey="refreshPeerKey(Number(index))" /></v-card-text>
      </v-card>
    </v-card-text>
  </v-card>
</template>

<script lang="ts">
import { copyToClipboard } from '@/plugins/copy'
import Peer from '@/components/WgPeer.vue'
import HttpUtils from '@/plugins/httputil'
import {
  applyWireGuardPrivateKeyInput,
  formatDuration,
  getStableItemKey,
  isStoredSecretRedacted,
  isVisibleSecret,
  parseDuration,
  readEditableSecret,
} from '../helpers'

export default {
  props: ['data'],
  emits: ['newWgKey', 'getWgPubKey', 'addPeer', 'delPeer', 'refreshPeerKey'],
  data() {
    return {
      showPrivateKey: false,
      hadStoredPrivateKey: false,
    }
  },
  watch: {
    data: {
      immediate: true,
      handler(d: any) {
        this.showPrivateKey = false
        this.hadStoredPrivateKey = isStoredSecretRedacted(d?.private_key, d?.private_key_set)
      },
    },
  },
  methods: {
    peerKey(peer: unknown, index: number) {
      return getStableItemKey(peer, index)
    },
    addPeer(kind: string) { this.$emit('addPeer', kind) },
    delPeer(index: number) { this.$emit('delPeer', index) },
    refreshPeerKey(index: number) { this.$emit('refreshPeerKey', index) },
    newKey() { this.$emit('newWgKey') },
    canCopy(value: unknown) { return isVisibleSecret(value) },
    async copySecret(value: string) {
      if (this.canCopy(value)) await copyToClipboard(value)
    },
    async copyPrivateKey() {
      if (this.canCopy(this.data?.private_key)) return copyToClipboard(this.data.private_key)
      if (!this.data?.id) return
      const response = await HttpUtils.post('api/wireguardSecret', { id: this.data.id, field: 'private_key' })
      if (response.success) await copyToClipboard(response.obj)
    },
    getWgPubKey() {
      if (this.canCopy(this.data?.private_key)) this.$emit('getWgPubKey', this.data.private_key)
    },
    addressFor(ipv6: boolean) {
      return (this.data?.address || []).find((value: string) => ipv6 ? value.includes(':') : !value.includes(':')) || ''
    },
    setAddress(ipv6: boolean, value: string) {
      if (!this.data) return
      const other = (this.data.address || []).filter((item: string) => ipv6 ? !item.includes(':') : item.includes(':'))
      this.data.address = value.trim() ? [...other, value.trim()] : other
    },
  },
  computed: {
    peers(): any[] {
      return Array.isArray(this.data?.peers) ? this.data.peers : []
    },
    privateKeyIsRedacted(): boolean {
      return isStoredSecretRedacted(this.data?.private_key, this.data?.private_key_set)
    },
    privateKeyValue: {
      get(): string {
        return readEditableSecret(this.data?.private_key)
      },
      set(value: string) {
        if (!this.data) return
        applyWireGuardPrivateKeyInput(this.data, value, this.hadStoredPrivateKey)
      },
    },
    serverIPv4: { get() { return this.addressFor(false) }, set(value: string) { this.setAddress(false, value) } },
    serverIPv6: { get() { return this.addressFor(true) }, set(value: string) { this.setAddress(true, value) } },
    publicKey: {
      get() { return this.data?.ext?.public_key || '' },
      set(value: string) {
        if (!this.data) return
        if (!this.data.ext) this.data.ext = { keys: [] }
        this.data.ext.public_key = value
      },
    },
    clientExportEnabled: {
      get(): boolean {
        return this.data?.client_export_enabled ?? Boolean(this.data?.advertised_endpoint_host || this.data?.advertised_endpoint_port)
      },
      set(value: boolean) {
        if (!this.data) return
        this.data.client_export_enabled = value
      },
    },
    advertisedPort: {
      get() {
        return this.data?.advertised_endpoint_port || this.data?.listen_port || ''
      },
      set(value: number) {
        if (!this.data) return
        this.data.advertised_endpoint_port = Number.isInteger(value) && value >= 1 && value <= 65535 ? value : 0
      },
    },
    defaultClientMtu: {
      get() {
        return this.data?.default_client_mtu ?? this.data?.mtu ?? 1420
      },
      set(value: number) {
        if (!this.data) return
        this.data.default_client_mtu = Number.isFinite(value) && value > 0 ? Math.trunc(value) : undefined
      },
    },
    defaultClientKeepalive: {
      get() {
        return this.data?.default_client_keepalive ?? 25
      },
      set(value: number) {
        if (!this.data) return
        this.data.default_client_keepalive = Number.isFinite(value) && value >= 0 ? Math.trunc(value) : undefined
      },
    },
    systemEnabled: {
      get(): boolean { return Boolean(this.data?.system) },
      set(value: boolean) {
        if (!this.data) return
        this.data.system = value
      },
    },
    hubPeerForwarding: {
      get() { return this.data?.hub_peer_forwarding_enabled ?? this.data?.peer_to_peer_enabled ?? false },
      set(value: boolean) {
        if (!this.data) return
        this.data.hub_peer_forwarding_enabled = value
        this.data.peer_to_peer_enabled = value
      },
    },
    interfaceName: {
      get() { return this.data?.name || '' },
      set(value: string) {
        if (!this.data) return
        this.data.name = value.trim() || undefined
      },
    },
    listenEnabled: {
      get() { return Number(this.data?.listen_port || 0) > 0 },
      set(value: boolean) {
        if (!this.data) return
        this.data.listen_port = value ? Number(this.data.advertised_endpoint_port || 51820) : 0
      },
    },
    udpTimeout: {
      get() { return parseDuration(this.data?.udp_timeout, 'm', 5) },
      set(value: number) {
        if (!this.data) return
        this.data.udp_timeout = formatDuration(value, 'm', 1)
      },
    },
    defaultClientAllowed: {
      get() {
        const list = this.data?.default_client_allowed_ips ?? [this.data?.tunnel_ipv4_cidr, this.data?.tunnel_ipv6_cidr].filter(Boolean)
        return list.join(', ')
      },
      set(value: string) {
        if (!this.data) return
        this.data.default_client_allowed_ips = value.split(',').map(item => item.trim()).filter(Boolean)
      },
    },
    defaultClientDns: {
      get() { return (this.data?.default_client_dns || []).join(', ') },
      set(value: string) {
        if (!this.data) return
        this.data.default_client_dns = value.split(',').map(item => item.trim()).filter(Boolean)
      },
    },
  },
  components: { Peer },
}
</script>
