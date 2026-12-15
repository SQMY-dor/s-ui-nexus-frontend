<template>
  <v-alert type="info" variant="tonal" class="my-3" :text="$t('types.wg.endpointHelp')" />

  <v-card variant="outlined" class="mb-3">
    <v-card-title>{{ $t('types.wg.serverSection') }}</v-card-title>
    <v-card-text>
      <v-row>
        <v-col cols="12" md="8">
          <v-text-field
            v-model="privateKeyValue"
            :type="showPrivateKey && canCopy(model.private_key) ? 'text' : 'password'"
            :label="$t('types.wg.serverPrivateKey')"
            :placeholder="privateKeyIsRedacted ? $t('types.wg.secretRedacted') : ''"
            :hint="
              privateKeyIsRedacted
                ? $t('types.wg.secretRedacted')
                : $t('types.wg.privateKeyExportHint')
            "
            persistent-hint
          >
            <template #append-inner>
              <v-btn
                v-if="canCopy(model.private_key)"
                type="button"
                :icon="showPrivateKey ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
                size="small"
                variant="text"
                :aria-label="showPrivateKey ? $t('ui.hidePassword') : $t('ui.showPassword')"
                :aria-pressed="showPrivateKey"
                @click.stop="showPrivateKey = !showPrivateKey"
              />
              <v-btn
                type="button"
                icon="mdi-content-copy"
                size="small"
                variant="text"
                :disabled="!canCopy(model.private_key) && !(model.id && model.private_key_set)"
                :title="$t('types.wg.copySecret')"
                :aria-label="$t('types.wg.copySecret')"
                @click.stop="copyPrivateKey"
              />
              <v-btn
                type="button"
                icon="mdi-key-star"
                size="small"
                variant="text"
                :title="
                  $t(
                    canCopy(model.private_key) || privateKeyIsRedacted
                      ? 'types.wg.regenerateKeyPair'
                      : 'types.wg.generateKeyPair',
                  )
                "
                :aria-label="
                  $t(
                    canCopy(model.private_key) || privateKeyIsRedacted
                      ? 'types.wg.regenerateKeyPair'
                      : 'types.wg.generateKeyPair',
                  )
                "
                @click.stop="newKey"
              />
            </template>
          </v-text-field>
        </v-col>
        <v-col cols="12" md="8">
          <v-text-field v-model="publicKey" readonly :label="$t('types.wg.serverPublicKey')">
            <template #append-inner>
              <v-btn
                type="button"
                icon="mdi-content-copy"
                size="small"
                variant="text"
                :disabled="!publicKey"
                :title="$t('types.wg.copySecret')"
                :aria-label="$t('types.wg.copySecret')"
                @click.stop="copySecret(publicKey)"
              />
              <v-btn
                type="button"
                icon="mdi-refresh"
                size="small"
                variant="text"
                :disabled="!canCopy(model.private_key)"
                :title="$t('types.wg.regenerateKeyPair')"
                :aria-label="$t('types.wg.regenerateKeyPair')"
                @click.stop="getWgPubKey"
              />
            </template>
          </v-text-field>
        </v-col>
        <v-col cols="12" md="6">
          <v-text-field
            v-model="serverIPv4"
            :label="$t('types.wg.serverIpv4')"
            hint="/32"
            persistent-hint
          />
        </v-col>
        <v-col cols="12" md="6">
          <v-text-field
            v-model="serverIPv6"
            :label="$t('types.wg.serverIpv6')"
            hint="/128"
            persistent-hint
          />
        </v-col>
        <v-col cols="12" md="6">
          <v-text-field
            v-model="model.tunnel_ipv4_cidr"
            :label="$t('types.wg.tunnelIpv4')"
            :hint="$t('types.wg.tunnelOptional')"
            persistent-hint
          />
        </v-col>
        <v-col cols="12" md="6">
          <v-text-field
            v-model="model.tunnel_ipv6_cidr"
            :label="$t('types.wg.tunnelIpv6')"
            :hint="$t('types.wg.tunnelOptional')"
            persistent-hint
          />
        </v-col>
        <v-col cols="12" sm="6" md="4">
          <v-switch v-model="listenEnabled" color="primary" :label="$t('types.wg.listenEnabled')" />
        </v-col>
        <v-col v-if="listenEnabled" cols="12" sm="6" md="4">
          <v-text-field
            v-model.number="model.listen_port"
            :label="$t('types.wg.listenPort')"
            type="number"
            min="1"
            max="65535"
          />
        </v-col>
        <v-col cols="12" sm="6" md="4">
          <v-text-field v-model.number="model.mtu" label="MTU" type="number" min="576" />
        </v-col>
        <v-col cols="12" sm="6" md="4">
          <v-text-field
            v-model.number="udpTimeout"
            :label="$t('types.wg.udpTimeout')"
            type="number"
            min="0"
            :suffix="$t('date.m')"
          />
        </v-col>
      </v-row>
    </v-card-text>
  </v-card>

  <v-card variant="outlined" class="mb-3">
    <v-card-title class="d-flex align-center flex-wrap ga-2">
      <span>{{ $t('types.wg.clientExportSection') }}</span>
      <v-spacer />
      <v-switch
        v-model="clientExportEnabled"
        color="primary"
        hide-details
        class="flex-shrink-0"
        :label="$t('types.wg.clientExportEnabled')"
      />
    </v-card-title>
    <v-card-text v-if="clientExportEnabled">
      <v-alert
        type="warning"
        variant="tonal"
        class="mb-3"
        :text="$t('types.wg.advertisedEndpointHelp')"
      />
      <v-row>
        <v-col cols="12" md="8">
          <v-text-field
            v-model="model.advertised_endpoint_host"
            :label="$t('types.wg.advertisedHost')"
          />
        </v-col>
        <v-col cols="12" md="4">
          <v-text-field
            v-model.number="advertisedPort"
            :label="$t('types.wg.advertisedPort')"
            type="number"
            min="1"
            max="65535"
          />
        </v-col>
        <v-col cols="12">
          <v-text-field
            v-model="defaultClientAllowed"
            :label="$t('types.wg.defaultClientAllowed')"
            :hint="$t('commaSeparated')"
            persistent-hint
          />
        </v-col>
        <v-col cols="12" md="6">
          <v-text-field
            v-model="defaultClientDns"
            :label="$t('types.wg.defaultClientDns')"
            :hint="$t('commaSeparated')"
            persistent-hint
          />
        </v-col>
        <v-col cols="12" sm="6" md="3">
          <v-text-field
            v-model.number="defaultClientMtu"
            :label="$t('types.wg.clientMtu')"
            type="number"
            min="576"
          />
        </v-col>
        <v-col cols="12" sm="6" md="3">
          <v-text-field
            v-model.number="defaultClientKeepalive"
            :label="$t('types.wg.clientKeepalive')"
            type="number"
            min="0"
            :suffix="$t('date.s')"
          />
        </v-col>
      </v-row>
    </v-card-text>
  </v-card>

  <v-card variant="outlined" class="mb-3">
    <v-card-title>{{ $t('types.wg.runtimeSection') }}</v-card-title>
    <v-card-text>
      <v-row>
        <v-col cols="12" md="6">
          <v-switch
            v-model="hubPeerForwarding"
            color="primary"
            :label="$t('types.wg.peerToPeer')"
            :hint="$t('types.wg.peerToPeerHelp')"
            persistent-hint
          />
        </v-col>
        <v-col cols="12" md="6">
          <v-switch v-model="systemEnabled" color="primary" :label="$t('types.wg.sysIf')" />
        </v-col>
        <v-col v-if="systemEnabled" cols="12" md="6">
          <v-text-field v-model="interfaceName" :label="$t('types.wg.ifName')" />
        </v-col>
        <v-col v-if="systemEnabled" cols="12">
          <v-alert type="warning" variant="tonal" :text="$t('types.wg.systemHelp')" />
        </v-col>
      </v-row>
    </v-card-text>
  </v-card>

  <v-card v-if="data" variant="outlined">
    <v-card-title class="d-flex align-center flex-wrap ga-2">
      <span>{{ $t('types.wg.peers') }}</span>
      <v-spacer />
      <v-menu>
        <template #activator="{ props: activatorProps }">
          <v-btn
            type="button"
            v-bind="activatorProps"
            color="primary"
            variant="tonal"
            prepend-icon="mdi-plus"
          >
            {{ $t('actions.add') }}
          </v-btn>
        </template>
        <v-list>
          <v-list-item
            prepend-icon="mdi-laptop"
            :title="$t('types.wg.addGeneratedClient')"
            :subtitle="$t('types.wg.addGeneratedClientHelp')"
            @click="addPeer('generated_client')"
          />
          <v-list-item
            prepend-icon="mdi-server-network"
            :title="$t('types.wg.addExistingPeer')"
            :subtitle="$t('types.wg.addExistingPeerHelp')"
            @click="addPeer('existing_peer')"
          />
        </v-list>
      </v-menu>
    </v-card-title>
    <v-card-text>
      <v-alert
        v-if="peers.length === 0"
        type="info"
        variant="tonal"
        :text="$t('types.wg.noPeers')"
      />
      <v-card
        v-for="(peer, index) in peers"
        :key="peerKey(peer, index)"
        variant="tonal"
        class="mb-3"
      >
        <v-card-title class="d-flex align-center">
          <span class="text-truncate">{{
            peer.name || $t('types.wg.peer') + ' ' + (index + 1)
          }}</span>
          <v-spacer />
          <v-btn
            type="button"
            icon="mdi-delete-outline"
            color="error"
            variant="text"
            :aria-label="$t('actions.del')"
            @click="delPeer(index)"
          />
        </v-card-title>
        <v-card-text>
          <Peer
            :data="peer"
            :endpoint="model"
            :ext="model.ext"
            :index="index"
            @refresh-peer-key="refreshPeerKey(index)"
          />
        </v-card-text>
      </v-card>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import Peer from '@/components/WgPeer.vue'
import { copyToClipboard } from '@/plugins/copy'
import { HttpUtils } from '@/plugins/httputil'
import { type Endpoint, type WgPeer, type WireGuard } from '@/types/endpoints'
import {
  applyWireGuardPrivateKeyInput,
  formatDuration,
  getStableItemKey,
  isStoredSecretRedacted,
  isVisibleSecret,
  parseDuration,
  readEditableSecret,
} from '../helpers'

const props = defineProps<{
  data?: Endpoint | WireGuard
}>()

const emit = defineEmits<{
  newWgKey: []
  getWgPubKey: [privateKey: string]
  addPeer: [kind: string]
  delPeer: [index: number]
  refreshPeerKey: [index: number]
}>()

const model = computed<Endpoint>(() => (props.data ?? { type: 'wireguard' }) as Endpoint)
const showPrivateKey = ref(false)
const hadStoredPrivateKey = ref(false)

watch(
  () => props.data,
  (next) => {
    const wg = next as Endpoint | undefined
    showPrivateKey.value = false
    hadStoredPrivateKey.value = isStoredSecretRedacted(wg?.private_key, wg?.private_key_set)
  },
  { immediate: true },
)

function peerKey(peer: unknown, index: number): number {
  return getStableItemKey(peer, index)
}

function addPeer(kind: string): void {
  emit('addPeer', kind)
}

function delPeer(index: number): void {
  emit('delPeer', index)
}

function refreshPeerKey(index: number): void {
  emit('refreshPeerKey', index)
}

function newKey(): void {
  emit('newWgKey')
}

function canCopy(value: unknown): value is string {
  return isVisibleSecret(value)
}

async function copySecret(value: string): Promise<void> {
  if (canCopy(value)) {
    await copyToClipboard(value)
  }
}

async function copyPrivateKey(): Promise<void> {
  if (canCopy(model.value.private_key)) {
    await copyToClipboard(model.value.private_key)
    return
  }
  if (!model.value.id) {
    return
  }
  const response = await HttpUtils.post<string>('api/wireguardSecret', {
    id: model.value.id,
    field: 'private_key',
  })
  if (response.success && typeof response.obj === 'string') {
    await copyToClipboard(response.obj)
  }
}

function getWgPubKey(): void {
  if (canCopy(model.value.private_key)) {
    emit('getWgPubKey', model.value.private_key)
  }
}

function addressFor(ipv6: boolean): string {
  return (
    (model.value.address ?? []).find((value) =>
      ipv6 ? value.includes(':') : !value.includes(':'),
    ) ?? ''
  )
}

function setAddress(ipv6: boolean, value: string): void {
  if (!props.data) {
    return
  }
  const other = (model.value.address ?? []).filter((item) =>
    ipv6 ? !item.includes(':') : item.includes(':'),
  )
  const trimmed = value.trim()
  model.value.address = trimmed ? [...other, trimmed] : other
}

const peers = computed<WgPeer[]>(() => (Array.isArray(model.value.peers) ? model.value.peers : []))

const privateKeyIsRedacted = computed<boolean>(() =>
  isStoredSecretRedacted(model.value.private_key, model.value.private_key_set),
)

const privateKeyValue = computed<string>({
  get() {
    return readEditableSecret(model.value.private_key)
  },
  set(value: string) {
    if (!props.data) {
      return
    }
    applyWireGuardPrivateKeyInput(model.value, value, hadStoredPrivateKey.value)
  },
})

const serverIPv4 = computed<string>({
  get() {
    return addressFor(false)
  },
  set(value: string) {
    setAddress(false, value)
  },
})

const serverIPv6 = computed<string>({
  get() {
    return addressFor(true)
  },
  set(value: string) {
    setAddress(true, value)
  },
})

const publicKey = computed<string>({
  get() {
    return model.value.ext?.public_key ?? ''
  },
  set(value: string) {
    if (!props.data) {
      return
    }
    if (!model.value.ext) {
      model.value.ext = { keys: [] }
    }
    model.value.ext.public_key = value
  },
})

const clientExportEnabled = computed<boolean>({
  get() {
    return (
      model.value.client_export_enabled ??
      Boolean(model.value.advertised_endpoint_host || model.value.advertised_endpoint_port)
    )
  },
  set(value: boolean) {
    if (!props.data) {
      return
    }
    model.value.client_export_enabled = value
  },
})

const advertisedPort = computed<number | ''>({
  get() {
    return model.value.advertised_endpoint_port || model.value.listen_port || ''
  },
  set(value: number | string) {
    if (!props.data) {
      return
    }
    const n = typeof value === 'number' ? value : Number(value)
    model.value.advertised_endpoint_port = Number.isInteger(n) && n >= 1 && n <= 65535 ? n : 0
  },
})

const defaultClientMtu = computed<number>({
  get() {
    return model.value.default_client_mtu ?? model.value.mtu ?? 1420
  },
  set(value: number | string) {
    if (!props.data) {
      return
    }
    const n = typeof value === 'number' ? value : Number(value)
    model.value.default_client_mtu = Number.isFinite(n) && n > 0 ? Math.trunc(n) : undefined
  },
})

const defaultClientKeepalive = computed<number>({
  get() {
    return model.value.default_client_keepalive ?? 25
  },
  set(value: number | string) {
    if (!props.data) {
      return
    }
    const n = typeof value === 'number' ? value : Number(value)
    model.value.default_client_keepalive = Number.isFinite(n) && n >= 0 ? Math.trunc(n) : undefined
  },
})

const systemEnabled = computed<boolean>({
  get() {
    return Boolean(model.value.system)
  },
  set(value: boolean) {
    if (!props.data) {
      return
    }
    model.value.system = value
  },
})

const hubPeerForwarding = computed<boolean>({
  get() {
    return model.value.hub_peer_forwarding_enabled ?? model.value.peer_to_peer_enabled ?? false
  },
  set(value: boolean) {
    if (!props.data) {
      return
    }
    model.value.hub_peer_forwarding_enabled = value
    model.value.peer_to_peer_enabled = value
  },
})

const interfaceName = computed<string>({
  get() {
    return model.value.name ?? ''
  },
  set(value: string) {
    if (!props.data) {
      return
    }
    model.value.name = value.trim() || undefined
  },
})

const listenEnabled = computed<boolean>({
  get() {
    return Number(model.value.listen_port || 0) > 0
  },
  set(value: boolean) {
    if (!props.data) {
      return
    }
    model.value.listen_port = value ? Number(model.value.advertised_endpoint_port || 51820) : 0
  },
})

const udpTimeout = computed<number>({
  get() {
    return parseDuration(model.value.udp_timeout, 'm', 5)
  },
  set(value: number | string) {
    if (!props.data) {
      return
    }
    model.value.udp_timeout = formatDuration(value, 'm', 1)
  },
})

const defaultClientAllowed = computed<string>({
  get() {
    const list =
      model.value.default_client_allowed_ips ??
      [model.value.tunnel_ipv4_cidr, model.value.tunnel_ipv6_cidr].filter((item): item is string =>
        Boolean(item),
      )
    return list.join(', ')
  },
  set(value: string) {
    if (!props.data) {
      return
    }
    model.value.default_client_allowed_ips = value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  },
})

const defaultClientDns = computed<string>({
  get() {
    return (model.value.default_client_dns ?? []).join(', ')
  },
  set(value: string) {
    if (!props.data) {
      return
    }
    model.value.default_client_dns = value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  },
})
</script>
