<template>
  <v-alert type="info" variant="tonal" class="mb-3" :text="$t(managedClient ? 'types.wg.generatedClientHelp' : 'types.wg.existingPeerHelp')" />
  <v-row>
    <v-col cols="12" md="6"><v-text-field v-model="data.name" :label="$t('types.wg.peerName')" /></v-col>
    <v-col cols="12" md="6"><v-select v-model="mode" :label="$t('types.wg.peerMode')" :items="modeItems" /></v-col>
    <v-col v-if="managedClient" cols="12" md="8">
      <v-text-field
        :model-value="privateKeyDisplay"
        readonly
        :type="showClientPrivateKey && secretVisible(privateKeyDisplay) ? 'text' : 'password'"
        :label="$t('types.wg.clientPrivateKey')"
        :placeholder="privateKeyRedacted ? $t('types.wg.secretRedacted') : ''"
        :hint="privateKeyRedacted ? $t('types.wg.secretRedacted') : $t('types.wg.privateKeyExportHint')"
        persistent-hint
      >
        <template #append-inner>
          <v-btn
            v-if="secretVisible(privateKeyDisplay)"
            type="button"
            :icon="showClientPrivateKey ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
            size="small"
            variant="text"
            :aria-label="showClientPrivateKey ? $t('ui.hidePassword') : $t('ui.showPassword')"
            :aria-pressed="showClientPrivateKey"
            @click.stop="showClientPrivateKey = !showClientPrivateKey"
          />
          <v-btn
            icon="mdi-content-copy"
            size="small"
            variant="text"
            :disabled="!canCopyPrivateKey"
            :title="$t('types.wg.copySecret')"
            @click.stop="copyStoredSecret('client_private_key', privateKeyDisplay)"
          />
          <v-btn
            icon="mdi-key-star"
            size="small"
            variant="text"
            :title="$t(secretVisible(privateKeyDisplay) || privateKeyRedacted ? 'types.wg.regenerateKeyPair' : 'types.wg.generateKeyPair')"
            @click.stop="refreshKey"
          />
        </template>
      </v-text-field>
    </v-col>
    <v-col cols="12" md="8">
      <v-text-field v-model="data.public_key" :label="$t(managedClient ? 'types.wg.clientPublicKey' : 'types.wg.peerPublicKey')">
        <template #append-inner>
          <v-btn icon="mdi-content-copy" size="small" variant="text" :disabled="!data?.public_key" :title="$t('types.wg.copySecret')" @click.stop="copySecret(data.public_key)" />
          <v-btn v-if="managedClient" icon="mdi-key-star" size="small" variant="text" :title="$t(data?.public_key ? 'types.wg.regenerateKeyPair' : 'types.wg.generateKeyPair')" @click.stop="refreshKey" />
        </template>
      </v-text-field>
    </v-col>
    <v-col cols="12" md="8">
      <v-text-field
        v-model="pskValue"
        :type="showPsk && secretVisible(data?.pre_shared_key) ? 'text' : 'password'"
        :label="$t('types.wg.psk')"
        :placeholder="pskIsRedacted ? $t('types.wg.secretRedacted') : ''"
        :hint="pskIsRedacted ? $t('types.wg.secretRedacted') : ''"
        persistent-hint
      >
        <template #append-inner>
          <v-btn
            v-if="secretVisible(data?.pre_shared_key)"
            type="button"
            :icon="showPsk ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
            size="small"
            variant="text"
            :aria-label="showPsk ? $t('ui.hidePassword') : $t('ui.showPassword')"
            :aria-pressed="showPsk"
            @click.stop="showPsk = !showPsk"
          />
          <v-btn icon="mdi-content-copy" size="small" variant="text" :disabled="!canCopyPsk" :title="$t('types.wg.copySecret')" @click.stop="copyStoredSecret('pre_shared_key', data?.pre_shared_key)" />
          <v-btn icon="mdi-shield-key-outline" size="small" variant="text" :title="$t(hasPsk ? 'types.wg.regeneratePsk' : 'types.wg.generatePsk')" @click.stop="generatePsk" />
          <v-btn icon="mdi-close-circle-outline" size="small" variant="text" :disabled="!hasPsk" :title="$t('types.wg.clearPsk')" @click.stop="clearPsk" />
        </template>
      </v-text-field>
    </v-col>
  </v-row>

  <v-divider class="my-4" />
  <div class="text-subtitle-1 mb-2">{{ $t('types.wg.runtimePeerSection') }}</div>
  <v-row>
    <v-col cols="12" md="6"><v-select v-model="remoteEndpointMode" :label="$t('types.wg.remoteEndpointMode')" :items="remoteModeItems" /></v-col>
    <v-col v-if="remoteEndpointMode === 'static'" cols="12" md="8"><v-text-field v-model="data.static_remote_address" :label="$t('types.wg.staticRemoteAddress')" /></v-col>
    <v-col v-if="remoteEndpointMode === 'static'" cols="12" md="4"><v-text-field v-model.number="data.static_remote_port" :label="$t('types.wg.staticRemotePort')" type="number" min="1" max="65535" /></v-col>
    <v-col cols="12" md="6"><v-text-field v-model="assignedIPv4" :label="$t('types.wg.assignedIpv4')" :hint="$t('types.wg.assignedAddressOptional')" persistent-hint /></v-col>
    <v-col cols="12" md="6"><v-text-field v-model="assignedIPv6" :label="$t('types.wg.assignedIpv6')" :hint="$t('types.wg.assignedAddressOptional')" persistent-hint /></v-col>
    <v-col cols="12" md="6"><v-select v-model="runtimePreset" :label="$t('types.wg.runtimeRoutePreset')" :items="runtimePresetItems" @update:model-value="applyRuntimePreset" /></v-col>
    <v-col cols="12" md="6"><v-text-field v-model.number="data.persistent_keepalive_interval" :label="$t('types.wg.runtimeKeepalive')" type="number" min="0" :suffix="$t('date.s')" /></v-col>
    <v-col cols="12"><v-text-field v-model="runtimeAllowed" :label="$t('types.wg.runtimeAllowed')" :hint="$t('types.wg.runtimeAllowedHelp')" persistent-hint :readonly="runtimePreset !== 'custom'" /></v-col>
    <template v-if="peerRole === 'site_gateway'">
      <v-col cols="12"><v-text-field v-model="remoteSiteCidrs" :label="$t('types.wg.remoteSiteCidrs')" :hint="$t('commaSeparated')" persistent-hint /></v-col>
      <v-col cols="12"><v-text-field v-model="localSiteCidrs" :label="$t('types.wg.localSiteCidrs')" :hint="$t('commaSeparated')" persistent-hint /></v-col>
      <v-col cols="12"><v-alert type="warning" variant="tonal" :text="$t('types.wg.siteRouteHelp')" /></v-col>
    </template>
  </v-row>

  <template v-if="managedClient && endpoint?.client_export_enabled">
    <v-divider class="my-4" />
    <div class="text-subtitle-1 mb-2">{{ $t('types.wg.clientExportSection') }}</div>
    <v-row>
      <v-col cols="12" md="6"><v-select v-model="clientPreset" :label="$t('types.wg.routePreset')" :items="clientPresetItems" @update:model-value="applyClientPreset" /></v-col>
      <v-col cols="12" md="3"><v-switch v-model="includeIPv4" color="primary" :label="$t('types.wg.includeIpv4')" @update:model-value="applyClientPreset" /></v-col>
      <v-col cols="12" md="3"><v-switch v-model="includeIPv6" color="primary" :label="$t('types.wg.includeIpv6')" @update:model-value="applyClientPreset" /></v-col>
      <v-col cols="12"><v-text-field v-model="clientAllowed" :label="$t('types.wg.clientAllowed')" :hint="$t('types.wg.clientAllowedHelp')" persistent-hint :readonly="clientPreset !== 'custom' && clientPreset !== 'single_peer'" /></v-col>
      <v-col cols="12" md="6"><v-text-field v-model="clientDns" :label="$t('types.wg.clientDns')" :hint="$t('commaSeparated')" persistent-hint /></v-col>
      <v-col cols="12" sm="6" md="3"><v-text-field v-model.number="clientMtu" :label="$t('types.wg.clientMtu')" type="number" min="576" /></v-col>
      <v-col cols="12" sm="6" md="3"><v-text-field v-model.number="clientKeepalive" :label="$t('types.wg.clientKeepalive')" type="number" min="0" :suffix="$t('date.s')" /></v-col>
    </v-row>
  </template>
</template>

<script lang="ts">
import { copyToClipboard } from '@/plugins/copy'
import HttpUtils from '@/plugins/httputil'
import {
  applyWireGuardPskInput,
  clearWireGuardPsk,
  isStoredSecretRedacted,
  isVisibleSecret,
  readEditableSecret,
} from './helpers'

export default {
  props: ['data', 'endpoint', 'ext', 'index'],
  emits: ['refreshPeerKey'],
  data() {
    return {
      showPsk: false,
      showClientPrivateKey: false,
      hadStoredPsk: false,
    }
  },
  watch: {
    data: {
      immediate: true,
      handler(d: any) {
        this.showPsk = false
        this.showClientPrivateKey = false
        this.hadStoredPsk = isStoredSecretRedacted(
          d?.pre_shared_key,
          d?.pre_shared_key_set,
          Boolean(d?.pre_shared_key_clear),
        )
      },
    },
  },
  methods: {
    refreshKey() { this.$emit('refreshPeerKey') },
    secretVisible(value: unknown) { return isVisibleSecret(value) },
    async copySecret(value: string) {
      if (this.secretVisible(value)) await copyToClipboard(value)
    },
    async copyStoredSecret(field: string, value: unknown) {
      if (this.secretVisible(value)) return copyToClipboard(value as string)
      if (!this.endpoint?.id) return
      const response = await HttpUtils.post('api/wireguardSecret', { id: this.endpoint.id, field, publicKey: this.data?.public_key })
      if (response.success) await copyToClipboard(response.obj)
    },
    parseKeypair(lines: string[]) {
      const result = { private_key: '', public_key: '', pre_shared_key: '' }
      lines.forEach((line: string) => {
        if (line.startsWith('PrivateKey:')) result.private_key = line.substring(11).trim()
        if (line.startsWith('PublicKey:')) result.public_key = line.substring(10).trim()
        if (line.startsWith('PresharedKey:')) result.pre_shared_key = line.substring(13).trim()
      })
      return result
    },
    async generatePsk() {
      const msg = await HttpUtils.get('api/keypairs', { k: 'wireguard-psk' })
      if (!msg.success) return
      const parsed = this.parseKeypair(msg.obj || [])
      if (!parsed.pre_shared_key || !this.data) return
      this.data.pre_shared_key = parsed.pre_shared_key
      this.data.pre_shared_key_set = true
      delete this.data.pre_shared_key_clear
    },
    clearPsk() {
      if (!this.data) return
      this.showPsk = false
      clearWireGuardPsk(this.data)
    },
    applyRuntimePreset() {
      if (!this.data) return
      let values: string[]
      switch (this.runtimePreset) {
        case 'full_tunnel':
          values = ['0.0.0.0/0', '::/0']
          break
        case 'remote_networks':
          values = [this.data.assigned_ipv4, this.data.assigned_ipv6, ...(this.data.remote_site_cidrs || [])].filter(Boolean)
          break
        case 'custom':
          return
        default:
          values = [this.data.assigned_ipv4, this.data.assigned_ipv6].filter(Boolean)
      }
      this.data.runtime_allowed_ips = values
      this.data.server_allowed_ips = [...values]
      this.data.allowed_ips = [...values]
    },
    applyClientPreset() {
      if (!this.data) return
      const include4 = this.includeIPv4
      const include6 = this.includeIPv6
      let values: string[]
      switch (this.clientPreset) {
        case 'full_tunnel':
          values = ['0.0.0.0/0', '::/0']
          break
        case 'single_peer': {
          const target = (this.endpoint?.peers || []).find((peer: any) => peer !== this.data)
          values = target ? [target.assigned_ipv4, target.assigned_ipv6].filter(Boolean) : []
          break
        }
        case 'custom':
          return
        default:
          values = [this.endpoint?.tunnel_ipv4_cidr, this.endpoint?.tunnel_ipv6_cidr].filter(Boolean)
      }
      this.data.client_allowed_ips = values.filter(value => value.includes(':') ? include6 : include4)
    },
  },
  computed: {
    inferredKeyMode(): 'generated_client' | 'existing_peer' {
      if (this.data?.peer_key_mode) return this.data.peer_key_mode
      return (this.data?.client_private_key || this.data?.client_private_key_set || this.data?.peer_role === 'client' || this.data?.peer_mode === 'roaming_client')
        ? 'generated_client'
        : 'existing_peer'
    },
    managedClient(): boolean { return this.inferredKeyMode === 'generated_client' },
    peerRole(): string {
      if (this.data?.peer_role) return this.data.peer_role
      const m = this.mode
      return m === 'static_peer' ? 'fixed_node' : m === 'site_to_site' ? 'site_gateway' : 'client'
    },
    modeItems() {
      return [
        { title: this.$t('types.wg.roamingClient'), value: 'roaming_client' },
        { title: this.$t('types.wg.staticPeer'), value: 'static_peer' },
        { title: this.$t('types.wg.siteToSite'), value: 'site_to_site' },
      ]
    },
    runtimePresetItems() {
      return [
        { title: this.$t('types.wg.peerAddressesPreset'), value: 'peer_addresses' },
        { title: this.$t('types.wg.remoteNetworksPreset'), value: 'remote_networks' },
        { title: this.$t('types.wg.customPreset'), value: 'custom' },
        { title: this.$t('types.wg.fullTunnelPreset'), value: 'full_tunnel' },
      ]
    },
    clientPresetItems() {
      return [
        { title: this.$t('types.wg.virtualNetworkPreset'), value: 'virtual_network' },
        { title: this.$t('types.wg.singlePeerPreset'), value: 'single_peer' },
        { title: this.$t('types.wg.customPreset'), value: 'custom' },
        { title: this.$t('types.wg.fullTunnelPreset'), value: 'full_tunnel' },
      ]
    },
    remoteModeItems() {
      return [
        { title: this.$t('types.wg.dynamicEndpoint'), value: 'dynamic' },
        { title: this.$t('types.wg.staticEndpoint'), value: 'static' },
      ]
    },
    mode: {
      get() {
        return this.data?.peer_mode || (this.managedClient ? 'roaming_client' : 'static_peer')
      },
      set(value: string) {
        if (!this.data) return
        this.data.peer_mode = value
        this.data.peer_role = value === 'static_peer' ? 'fixed_node' : value === 'site_to_site' ? 'site_gateway' : 'client'
        if (this.data.peer_role === 'site_gateway' && this.runtimePreset === 'peer_addresses') {
          this.data.runtime_route_preset = 'remote_networks'
        }
        this.applyRuntimePreset()
      },
    },
    remoteEndpointMode: {
      get() {
        return this.data?.remote_endpoint_mode || (this.data?.static_remote_address ? 'static' : 'dynamic')
      },
      set(value: string) {
        if (!this.data) return
        this.data.remote_endpoint_mode = value
      },
    },
    runtimePreset: {
      get() {
        if (this.data?.runtime_route_preset) return this.data.runtime_route_preset
        const allowed = this.data?.runtime_allowed_ips || this.data?.server_allowed_ips || this.data?.allowed_ips || []
        if (allowed.some((value: string) => value.endsWith('/0'))) return 'full_tunnel'
        return this.peerRole === 'site_gateway' ? 'remote_networks' : 'peer_addresses'
      },
      set(value: string) {
        if (!this.data) return
        this.data.runtime_route_preset = value
      },
    },
    clientPreset: {
      get() { return this.data?.client_route_preset || 'virtual_network' },
      set(value: string) {
        if (!this.data) return
        this.data.client_route_preset = value
      },
    },
    includeIPv4: {
      get(): boolean {
        return this.data?.include_ipv4 ?? Boolean(this.data?.assigned_ipv4 || this.endpoint?.tunnel_ipv4_cidr)
      },
      set(value: boolean) {
        if (!this.data) return
        this.data.include_ipv4 = value
      },
    },
    includeIPv6: {
      get(): boolean {
        return this.data?.include_ipv6 ?? Boolean(this.data?.assigned_ipv6 || this.endpoint?.tunnel_ipv6_cidr)
      },
      set(value: boolean) {
        if (!this.data) return
        this.data.include_ipv6 = value
      },
    },
    clientMtu: {
      get() {
        return this.data?.client_mtu ?? this.endpoint?.default_client_mtu ?? this.endpoint?.mtu ?? 1420
      },
      set(value: number) {
        if (!this.data) return
        this.data.client_mtu = Number.isFinite(value) && value > 0 ? Math.trunc(value) : undefined
      },
    },
    clientKeepalive: {
      get() {
        return this.data?.client_keepalive ?? this.endpoint?.default_client_keepalive ?? 25
      },
      set(value: number) {
        if (!this.data) return
        this.data.client_keepalive = Number.isFinite(value) && value >= 0 ? Math.trunc(value) : undefined
      },
    },
    assignedIPv4: {
      get() { return this.data?.assigned_ipv4 || '' },
      set(value: string) {
        if (!this.data) return
        this.data.assigned_ipv4 = value.trim() || undefined
        this.applyRuntimePreset()
      },
    },
    assignedIPv6: {
      get() { return this.data?.assigned_ipv6 || '' },
      set(value: string) {
        if (!this.data) return
        this.data.assigned_ipv6 = value.trim() || undefined
        this.applyRuntimePreset()
      },
    },
    runtimeAllowed: {
      get() { return (this.data?.runtime_allowed_ips || this.data?.server_allowed_ips || this.data?.allowed_ips || []).join(', ') },
      set(value: string) {
        if (!this.data) return
        const values = value.split(',').map(item => item.trim()).filter(Boolean)
        this.data.runtime_allowed_ips = values
        this.data.server_allowed_ips = [...values]
        this.data.allowed_ips = [...values]
      },
    },
    clientAllowed: {
      get() { return (this.data?.client_allowed_ips || []).join(', ') },
      set(value: string) {
        if (!this.data) return
        this.data.client_allowed_ips = value.split(',').map(item => item.trim()).filter(Boolean)
      },
    },
    clientDns: {
      get() { return (this.data?.client_dns ?? this.endpoint?.default_client_dns ?? []).join(', ') },
      set(value: string) {
        if (!this.data) return
        this.data.client_dns = value.split(',').map(item => item.trim()).filter(Boolean)
      },
    },
    remoteSiteCidrs: {
      get() { return (this.data?.remote_site_cidrs || []).join(', ') },
      set(value: string) {
        if (!this.data) return
        this.data.remote_site_cidrs = value.split(',').map(item => item.trim()).filter(Boolean)
        this.applyRuntimePreset()
      },
    },
    localSiteCidrs: {
      get() { return (this.data?.local_site_cidrs || []).join(', ') },
      set(value: string) {
        if (!this.data) return
        this.data.local_site_cidrs = value.split(',').map(item => item.trim()).filter(Boolean)
      },
    },
    privateKeyDisplay(): string {
      if (this.secretVisible(this.data?.client_private_key)) return this.data.client_private_key
      const legacy = this.ext?.keys?.find((key: any) => key.public_key === this.data?.public_key)
      return readEditableSecret(legacy?.private_key)
    },
    privateKeyRedacted(): boolean {
      return isStoredSecretRedacted(this.privateKeyDisplay || this.data?.client_private_key, this.data?.client_private_key_set)
    },
    pskIsRedacted(): boolean {
      return isStoredSecretRedacted(
        this.data?.pre_shared_key,
        this.data?.pre_shared_key_set,
        Boolean(this.data?.pre_shared_key_clear),
      )
    },
    hasPsk(): boolean {
      return this.secretVisible(this.data?.pre_shared_key) || this.pskIsRedacted
    },
    pskValue: {
      get(): string {
        return readEditableSecret(this.data?.pre_shared_key)
      },
      set(value: string) {
        if (!this.data) return
        applyWireGuardPskInput(this.data, value, this.hadStoredPsk)
      },
    },
    canCopyPrivateKey(): boolean {
      return this.secretVisible(this.privateKeyDisplay) || Boolean(this.endpoint?.id && this.data?.client_private_key_set)
    },
    canCopyPsk(): boolean {
      return this.secretVisible(this.data?.pre_shared_key) || Boolean(this.endpoint?.id && this.pskIsRedacted)
    },
  },
}
</script>
