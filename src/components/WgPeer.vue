<template>
  <v-alert
    type="info"
    variant="tonal"
    class="mb-3"
    :text="$t(managedClient ? 'types.wg.generatedClientHelp' : 'types.wg.existingPeerHelp')"
  />
  <v-row>
    <v-col cols="12" md="6">
      <v-text-field v-model="data.name" :label="$t('types.wg.peerName')" />
    </v-col>
    <v-col cols="12" md="6">
      <v-select v-model="mode" :label="$t('types.wg.peerMode')" :items="modeItems" />
    </v-col>
    <v-col v-if="managedClient" cols="12" md="8">
      <v-text-field
        :model-value="privateKeyDisplay"
        readonly
        :type="showClientPrivateKey && secretVisible(privateKeyDisplay) ? 'text' : 'password'"
        :label="$t('types.wg.clientPrivateKey')"
        :placeholder="privateKeyRedacted ? $t('types.wg.secretRedacted') : ''"
        :hint="
          privateKeyRedacted ? $t('types.wg.secretRedacted') : $t('types.wg.privateKeyExportHint')
        "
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
            type="button"
            icon="mdi-content-copy"
            size="small"
            variant="text"
            :disabled="!canCopyPrivateKey"
            :aria-label="$t('types.wg.copySecret')"
            :title="$t('types.wg.copySecret')"
            @click.stop="copyStoredSecret('client_private_key', privateKeyDisplay)"
          />
          <v-btn
            type="button"
            icon="mdi-key-star"
            size="small"
            variant="text"
            :aria-label="
              $t(
                secretVisible(privateKeyDisplay) || privateKeyRedacted
                  ? 'types.wg.regenerateKeyPair'
                  : 'types.wg.generateKeyPair',
              )
            "
            :title="
              $t(
                secretVisible(privateKeyDisplay) || privateKeyRedacted
                  ? 'types.wg.regenerateKeyPair'
                  : 'types.wg.generateKeyPair',
              )
            "
            @click.stop="refreshKey"
          />
        </template>
      </v-text-field>
    </v-col>
    <v-col cols="12" md="8">
      <v-text-field
        v-model="data.public_key"
        :label="$t(managedClient ? 'types.wg.clientPublicKey' : 'types.wg.peerPublicKey')"
      >
        <template #append-inner>
          <v-btn
            type="button"
            icon="mdi-content-copy"
            size="small"
            variant="text"
            :disabled="!data.public_key"
            :aria-label="$t('types.wg.copySecret')"
            :title="$t('types.wg.copySecret')"
            @click.stop="copySecret(data.public_key)"
          />
          <v-btn
            v-if="managedClient"
            type="button"
            icon="mdi-key-star"
            size="small"
            variant="text"
            :aria-label="
              $t(data.public_key ? 'types.wg.regenerateKeyPair' : 'types.wg.generateKeyPair')
            "
            :title="$t(data.public_key ? 'types.wg.regenerateKeyPair' : 'types.wg.generateKeyPair')"
            @click.stop="refreshKey"
          />
        </template>
      </v-text-field>
    </v-col>
    <v-col cols="12" md="8">
      <v-text-field
        v-model="pskValue"
        :type="showPsk && secretVisible(data.pre_shared_key) ? 'text' : 'password'"
        :label="$t('types.wg.psk')"
        :placeholder="pskIsRedacted ? $t('types.wg.secretRedacted') : ''"
        :hint="pskIsRedacted ? $t('types.wg.secretRedacted') : ''"
        persistent-hint
      >
        <template #append-inner>
          <v-btn
            v-if="secretVisible(data.pre_shared_key)"
            type="button"
            :icon="showPsk ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
            size="small"
            variant="text"
            :aria-label="showPsk ? $t('ui.hidePassword') : $t('ui.showPassword')"
            :aria-pressed="showPsk"
            @click.stop="showPsk = !showPsk"
          />
          <v-btn
            type="button"
            icon="mdi-content-copy"
            size="small"
            variant="text"
            :disabled="!canCopyPsk"
            :aria-label="$t('types.wg.copySecret')"
            :title="$t('types.wg.copySecret')"
            @click.stop="copyStoredSecret('pre_shared_key', data.pre_shared_key)"
          />
          <v-btn
            type="button"
            icon="mdi-shield-key-outline"
            size="small"
            variant="text"
            :aria-label="$t(hasPsk ? 'types.wg.regeneratePsk' : 'types.wg.generatePsk')"
            :title="$t(hasPsk ? 'types.wg.regeneratePsk' : 'types.wg.generatePsk')"
            @click.stop="generatePsk"
          />
          <v-btn
            type="button"
            icon="mdi-close-circle-outline"
            size="small"
            variant="text"
            :disabled="!hasPsk"
            :aria-label="$t('types.wg.clearPsk')"
            :title="$t('types.wg.clearPsk')"
            @click.stop="clearPsk"
          />
        </template>
      </v-text-field>
    </v-col>
  </v-row>

  <v-divider class="my-4" />
  <div class="text-subtitle-1 mb-2">{{ $t('types.wg.runtimePeerSection') }}</div>
  <v-row>
    <v-col cols="12" md="6">
      <v-select
        v-model="remoteEndpointMode"
        :label="$t('types.wg.remoteEndpointMode')"
        :items="remoteModeItems"
      />
    </v-col>
    <v-col v-if="remoteEndpointMode === 'static'" cols="12" md="8">
      <v-text-field
        v-model="data.static_remote_address"
        :label="$t('types.wg.staticRemoteAddress')"
      />
    </v-col>
    <v-col v-if="remoteEndpointMode === 'static'" cols="12" md="4">
      <v-text-field
        v-model.number="data.static_remote_port"
        :label="$t('types.wg.staticRemotePort')"
        type="number"
        min="1"
        max="65535"
      />
    </v-col>
    <v-col cols="12" md="6">
      <v-text-field
        v-model="assignedIPv4"
        :label="$t('types.wg.assignedIpv4')"
        :hint="$t('types.wg.assignedAddressOptional')"
        persistent-hint
      />
    </v-col>
    <v-col cols="12" md="6">
      <v-text-field
        v-model="assignedIPv6"
        :label="$t('types.wg.assignedIpv6')"
        :hint="$t('types.wg.assignedAddressOptional')"
        persistent-hint
      />
    </v-col>
    <v-col cols="12" md="6">
      <v-select
        v-model="runtimePreset"
        :label="$t('types.wg.runtimeRoutePreset')"
        :items="runtimePresetItems"
        @update:model-value="applyRuntimePreset"
      />
    </v-col>
    <v-col cols="12" md="6">
      <v-text-field
        v-model.number="data.persistent_keepalive_interval"
        :label="$t('types.wg.runtimeKeepalive')"
        type="number"
        min="0"
        :suffix="$t('date.s')"
      />
    </v-col>
    <v-col cols="12">
      <v-text-field
        v-model="runtimeAllowed"
        :label="$t('types.wg.runtimeAllowed')"
        :hint="$t('types.wg.runtimeAllowedHelp')"
        persistent-hint
        :readonly="runtimePreset !== 'custom'"
      />
    </v-col>
    <template v-if="peerRole === 'site_gateway'">
      <v-col cols="12">
        <v-text-field
          v-model="remoteSiteCidrs"
          :label="$t('types.wg.remoteSiteCidrs')"
          :hint="$t('commaSeparated')"
          persistent-hint
        />
      </v-col>
      <v-col cols="12">
        <v-text-field
          v-model="localSiteCidrs"
          :label="$t('types.wg.localSiteCidrs')"
          :hint="$t('commaSeparated')"
          persistent-hint
        />
      </v-col>
      <v-col cols="12">
        <v-alert type="warning" variant="tonal" :text="$t('types.wg.siteRouteHelp')" />
      </v-col>
    </template>
  </v-row>

  <template v-if="managedClient && endpoint?.client_export_enabled">
    <v-divider class="my-4" />
    <div class="text-subtitle-1 mb-2">{{ $t('types.wg.clientExportSection') }}</div>
    <v-row>
      <v-col cols="12" md="6">
        <v-select
          v-model="clientPreset"
          :label="$t('types.wg.routePreset')"
          :items="clientPresetItems"
          @update:model-value="applyClientPreset"
        />
      </v-col>
      <v-col cols="12" md="3">
        <v-switch
          v-model="includeIPv4"
          color="primary"
          :label="$t('types.wg.includeIpv4')"
          @update:model-value="applyClientPreset"
        />
      </v-col>
      <v-col cols="12" md="3">
        <v-switch
          v-model="includeIPv6"
          color="primary"
          :label="$t('types.wg.includeIpv6')"
          @update:model-value="applyClientPreset"
        />
      </v-col>
      <v-col cols="12">
        <v-text-field
          v-model="clientAllowed"
          :label="$t('types.wg.clientAllowed')"
          :hint="$t('types.wg.clientAllowedHelp')"
          persistent-hint
          :readonly="clientPreset !== 'custom' && clientPreset !== 'single_peer'"
        />
      </v-col>
      <v-col cols="12" md="6">
        <v-text-field
          v-model="clientDns"
          :label="$t('types.wg.clientDns')"
          :hint="$t('commaSeparated')"
          persistent-hint
        />
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <v-text-field
          v-model.number="clientMtu"
          :label="$t('types.wg.clientMtu')"
          type="number"
          min="576"
        />
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <v-text-field
          v-model.number="clientKeepalive"
          :label="$t('types.wg.clientKeepalive')"
          type="number"
          min="0"
          :suffix="$t('date.s')"
        />
      </v-col>
    </v-row>
  </template>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { copyToClipboard } from '@/plugins/copy'
import { HttpUtils } from '@/plugins/httputil'
import { type Endpoint, type EndpointExt, type WgPeer as WgPeerModel } from '@/types/endpoints'
import {
  applyWireGuardPskInput,
  clearWireGuardPsk,
  isStoredSecretRedacted,
  isVisibleSecret,
  readEditableSecret,
} from './helpers'

type PeerMode = NonNullable<WgPeerModel['peer_mode']>
type PeerRole = NonNullable<WgPeerModel['peer_role']>
type PeerKeyMode = NonNullable<WgPeerModel['peer_key_mode']>
type RemoteEndpointMode = NonNullable<WgPeerModel['remote_endpoint_mode']>
type RuntimeRoutePreset = NonNullable<WgPeerModel['runtime_route_preset']>
type ClientRoutePreset = NonNullable<WgPeerModel['client_route_preset']>

const props = defineProps<{
  data: WgPeerModel
  endpoint?: Endpoint
  ext?: EndpointExt
  index?: number
}>()

const emit = defineEmits<{
  refreshPeerKey: []
}>()

const { t } = useI18n()

const showPsk = ref(false)
const showClientPrivateKey = ref(false)
const hadStoredPsk = ref(false)

watch(
  () => props.data,
  (peer) => {
    showPsk.value = false
    showClientPrivateKey.value = false
    hadStoredPsk.value = isStoredSecretRedacted(
      peer?.pre_shared_key,
      peer?.pre_shared_key_set,
      Boolean(peer?.pre_shared_key_clear),
    )
  },
  { immediate: true },
)

const secretVisible = (value: unknown): boolean => isVisibleSecret(value)

const inferredKeyMode = computed<PeerKeyMode>(() => {
  if (props.data.peer_key_mode) {
    return props.data.peer_key_mode
  }
  return props.data.client_private_key ||
    props.data.client_private_key_set ||
    props.data.peer_role === 'client' ||
    props.data.peer_mode === 'roaming_client'
    ? 'generated_client'
    : 'existing_peer'
})

const managedClient = computed<boolean>(() => inferredKeyMode.value === 'generated_client')

const modeItems = computed<Array<{ title: string; value: PeerMode }>>(() => [
  { title: t('types.wg.roamingClient'), value: 'roaming_client' },
  { title: t('types.wg.staticPeer'), value: 'static_peer' },
  { title: t('types.wg.siteToSite'), value: 'site_to_site' },
])

const runtimePresetItems = computed<Array<{ title: string; value: RuntimeRoutePreset }>>(() => [
  { title: t('types.wg.peerAddressesPreset'), value: 'peer_addresses' },
  { title: t('types.wg.remoteNetworksPreset'), value: 'remote_networks' },
  { title: t('types.wg.customPreset'), value: 'custom' },
  { title: t('types.wg.fullTunnelPreset'), value: 'full_tunnel' },
])

const clientPresetItems = computed<Array<{ title: string; value: ClientRoutePreset }>>(() => [
  { title: t('types.wg.virtualNetworkPreset'), value: 'virtual_network' },
  { title: t('types.wg.singlePeerPreset'), value: 'single_peer' },
  { title: t('types.wg.customPreset'), value: 'custom' },
  { title: t('types.wg.fullTunnelPreset'), value: 'full_tunnel' },
])

const remoteModeItems = computed<Array<{ title: string; value: RemoteEndpointMode }>>(() => [
  { title: t('types.wg.dynamicEndpoint'), value: 'dynamic' },
  { title: t('types.wg.staticEndpoint'), value: 'static' },
])

const peerRole = computed<PeerRole>(() => {
  if (props.data.peer_role) {
    return props.data.peer_role
  }
  const currentMode =
    props.data.peer_mode || (managedClient.value ? 'roaming_client' : 'static_peer')
  if (currentMode === 'static_peer') {
    return 'fixed_node'
  }
  if (currentMode === 'site_to_site') {
    return 'site_gateway'
  }
  return 'client'
})

const runtimePreset = computed<RuntimeRoutePreset>({
  get: () => {
    if (props.data.runtime_route_preset) {
      return props.data.runtime_route_preset
    }
    const allowed =
      props.data.runtime_allowed_ips ||
      props.data.server_allowed_ips ||
      props.data.allowed_ips ||
      []
    if (allowed.some((value) => value.endsWith('/0'))) {
      return 'full_tunnel'
    }
    return peerRole.value === 'site_gateway' ? 'remote_networks' : 'peer_addresses'
  },
  set: (value: RuntimeRoutePreset) => {
    props.data.runtime_route_preset = value
  },
})

const applyRuntimePreset = (): void => {
  let values: string[]
  switch (runtimePreset.value) {
    case 'full_tunnel':
      values = ['0.0.0.0/0', '::/0']
      break
    case 'remote_networks':
      values = [
        props.data.assigned_ipv4,
        props.data.assigned_ipv6,
        ...(props.data.remote_site_cidrs ?? []),
      ].filter((item): item is string => Boolean(item))
      break
    case 'custom':
      return
    default:
      values = [props.data.assigned_ipv4, props.data.assigned_ipv6].filter((item): item is string =>
        Boolean(item),
      )
  }
  props.data.runtime_allowed_ips = values
  props.data.server_allowed_ips = [...values]
  props.data.allowed_ips = [...values]
}

const mode = computed<PeerMode>({
  get: () => props.data.peer_mode || (managedClient.value ? 'roaming_client' : 'static_peer'),
  set: (value: PeerMode) => {
    props.data.peer_mode = value
    props.data.peer_role =
      value === 'static_peer' ? 'fixed_node' : value === 'site_to_site' ? 'site_gateway' : 'client'
    if (props.data.peer_role === 'site_gateway' && runtimePreset.value === 'peer_addresses') {
      props.data.runtime_route_preset = 'remote_networks'
    }
    applyRuntimePreset()
  },
})

const remoteEndpointMode = computed<RemoteEndpointMode>({
  get: () =>
    props.data.remote_endpoint_mode || (props.data.static_remote_address ? 'static' : 'dynamic'),
  set: (value: RemoteEndpointMode) => {
    props.data.remote_endpoint_mode = value
  },
})

const clientPreset = computed<ClientRoutePreset>({
  get: () => props.data.client_route_preset || 'virtual_network',
  set: (value: ClientRoutePreset) => {
    props.data.client_route_preset = value
  },
})

const includeIPv4 = computed<boolean>({
  get: () =>
    props.data.include_ipv4 ??
    Boolean(props.data.assigned_ipv4 || props.endpoint?.tunnel_ipv4_cidr),
  set: (value: boolean) => {
    props.data.include_ipv4 = value
  },
})

const includeIPv6 = computed<boolean>({
  get: () =>
    props.data.include_ipv6 ??
    Boolean(props.data.assigned_ipv6 || props.endpoint?.tunnel_ipv6_cidr),
  set: (value: boolean) => {
    props.data.include_ipv6 = value
  },
})

const applyClientPreset = (): void => {
  const include4 = includeIPv4.value
  const include6 = includeIPv6.value
  let values: string[]
  switch (clientPreset.value) {
    case 'full_tunnel':
      values = ['0.0.0.0/0', '::/0']
      break
    case 'single_peer': {
      const target = (props.endpoint?.peers ?? []).find((peer) => peer !== props.data)
      values = target
        ? [target.assigned_ipv4, target.assigned_ipv6].filter((item): item is string =>
            Boolean(item),
          )
        : []
      break
    }
    case 'custom':
      return
    default:
      values = [props.endpoint?.tunnel_ipv4_cidr, props.endpoint?.tunnel_ipv6_cidr].filter(
        (item): item is string => Boolean(item),
      )
  }
  props.data.client_allowed_ips = values.filter((value) =>
    value.includes(':') ? include6 : include4,
  )
}

const clientMtu = computed<number>({
  get: () =>
    props.data.client_mtu ?? props.endpoint?.default_client_mtu ?? props.endpoint?.mtu ?? 1420,
  set: (value: number) => {
    props.data.client_mtu = Number.isFinite(value) && value > 0 ? Math.trunc(value) : undefined
  },
})

const clientKeepalive = computed<number>({
  get: () => props.data.client_keepalive ?? props.endpoint?.default_client_keepalive ?? 25,
  set: (value: number) => {
    props.data.client_keepalive =
      Number.isFinite(value) && value >= 0 ? Math.trunc(value) : undefined
  },
})

const assignedIPv4 = computed<string>({
  get: () => props.data.assigned_ipv4 || '',
  set: (value: string) => {
    props.data.assigned_ipv4 = value.trim() || undefined
    applyRuntimePreset()
  },
})

const assignedIPv6 = computed<string>({
  get: () => props.data.assigned_ipv6 || '',
  set: (value: string) => {
    props.data.assigned_ipv6 = value.trim() || undefined
    applyRuntimePreset()
  },
})

const splitCsv = (value: string): string[] =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

const runtimeAllowed = computed<string>({
  get: () =>
    (
      props.data.runtime_allowed_ips ||
      props.data.server_allowed_ips ||
      props.data.allowed_ips ||
      []
    ).join(', '),
  set: (value: string) => {
    const values = splitCsv(value)
    props.data.runtime_allowed_ips = values
    props.data.server_allowed_ips = [...values]
    props.data.allowed_ips = [...values]
  },
})

const clientAllowed = computed<string>({
  get: () => (props.data.client_allowed_ips ?? []).join(', '),
  set: (value: string) => {
    props.data.client_allowed_ips = splitCsv(value)
  },
})

const clientDns = computed<string>({
  get: () => (props.data.client_dns ?? props.endpoint?.default_client_dns ?? []).join(', '),
  set: (value: string) => {
    props.data.client_dns = splitCsv(value)
  },
})

const remoteSiteCidrs = computed<string>({
  get: () => (props.data.remote_site_cidrs ?? []).join(', '),
  set: (value: string) => {
    props.data.remote_site_cidrs = splitCsv(value)
    applyRuntimePreset()
  },
})

const localSiteCidrs = computed<string>({
  get: () => (props.data.local_site_cidrs ?? []).join(', '),
  set: (value: string) => {
    props.data.local_site_cidrs = splitCsv(value)
  },
})

const privateKeyDisplay = computed<string>(() => {
  if (secretVisible(props.data.client_private_key)) {
    return props.data.client_private_key ?? ''
  }
  const legacy = props.ext?.keys?.find((key) => key.public_key === props.data.public_key)
  return readEditableSecret(legacy?.private_key)
})

const privateKeyRedacted = computed<boolean>(() =>
  isStoredSecretRedacted(
    privateKeyDisplay.value || props.data.client_private_key,
    props.data.client_private_key_set,
  ),
)

const pskIsRedacted = computed<boolean>(() =>
  isStoredSecretRedacted(
    props.data.pre_shared_key,
    props.data.pre_shared_key_set,
    Boolean(props.data.pre_shared_key_clear),
  ),
)

const hasPsk = computed<boolean>(
  () => secretVisible(props.data.pre_shared_key) || pskIsRedacted.value,
)

const pskValue = computed<string>({
  get: () => readEditableSecret(props.data.pre_shared_key),
  set: (value: string) => {
    applyWireGuardPskInput(props.data, value, hadStoredPsk.value)
  },
})

const canCopyPrivateKey = computed<boolean>(
  () =>
    secretVisible(privateKeyDisplay.value) ||
    Boolean(props.endpoint?.id && props.data.client_private_key_set),
)

const canCopyPsk = computed<boolean>(
  () =>
    secretVisible(props.data.pre_shared_key) || Boolean(props.endpoint?.id && pskIsRedacted.value),
)

const refreshKey = (): void => {
  emit('refreshPeerKey')
}

const copySecret = async (value: string): Promise<void> => {
  if (secretVisible(value)) {
    await copyToClipboard(value)
  }
}

const copyStoredSecret = async (field: string, value: unknown): Promise<void> => {
  if (secretVisible(value)) {
    await copyToClipboard(value as string)
    return
  }
  if (!props.endpoint?.id) {
    return
  }
  const response = await HttpUtils.post<string>('api/wireguardSecret', {
    id: props.endpoint.id,
    field,
    publicKey: props.data.public_key,
  })
  if (response.success && typeof response.obj === 'string') {
    await copyToClipboard(response.obj)
  }
}

const parseKeypair = (
  lines: string[],
): { private_key: string; public_key: string; pre_shared_key: string } => {
  const result = { private_key: '', public_key: '', pre_shared_key: '' }
  for (const line of lines) {
    if (line.startsWith('PrivateKey:')) {
      result.private_key = line.substring(11).trim()
    }
    if (line.startsWith('PublicKey:')) {
      result.public_key = line.substring(10).trim()
    }
    if (line.startsWith('PresharedKey:')) {
      result.pre_shared_key = line.substring(13).trim()
    }
  }
  return result
}

const generatePsk = async (): Promise<void> => {
  const msg = await HttpUtils.get<string[]>('api/keypairs', { k: 'wireguard-psk' })
  if (!msg.success) {
    return
  }
  const parsed = parseKeypair(Array.isArray(msg.obj) ? msg.obj : [])
  if (!parsed.pre_shared_key) {
    return
  }
  props.data.pre_shared_key = parsed.pre_shared_key
  props.data.pre_shared_key_set = true
  delete props.data.pre_shared_key_clear
}

const clearPsk = (): void => {
  showPsk.value = false
  clearWireGuardPsk(props.data)
}
</script>
