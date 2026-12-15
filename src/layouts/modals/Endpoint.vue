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
            type="button"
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
              :disabled="(endpoint.id ?? 0) > 0"
              :label="$t('type')"
              :items="epTypeItems"
              @update:model-value="changeType"
            />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <v-text-field
              v-model="endpoint.tag"
              class="sui-mono"
              :label="$t('objects.tag')"
              hide-details
            />
          </v-col>
        </v-row>

        <div class="d-flex flex-column ga-3">
          <Wireguard
            v-if="endpoint.type === epTypes.Wireguard"
            :data="endpoint"
            @get-wg-pub-key="getWgPubKey"
            @new-wg-key="newWgKey"
            @add-peer="addWgPeer"
            @del-peer="delWgPeer"
            @refresh-peer-key="refreshWgPeerKey"
          />
          <Warp v-if="endpoint.type === epTypes.Warp" :data="endpoint" />
          <TailscaleVue v-if="endpoint.type === epTypes.Tailscale" :data="endpoint" />
          <Dial :dial="endpoint" />
        </div>
      </div>

      <v-divider />

      <div class="sui-modal-actions">
        <v-btn type="button" variant="text" :disabled="loading" @click="closeModal">
          {{ $t('actions.close') }}
        </v-btn>
        <v-btn
          type="button"
          color="primary"
          variant="outlined"
          :loading="loading"
          :disabled="loading"
          @click="saveChanges(false)"
        >
          {{ $t('actions.save') }}
        </v-btn>
        <v-btn
          type="button"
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

<script setup lang="ts">
import { push } from 'notivue'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import Dial from '@/components/Dial.vue'
import TailscaleVue from '@/components/protocols/Tailscale.vue'
import Warp from '@/components/protocols/Warp.vue'
import Wireguard from '@/components/protocols/Wireguard.vue'
import { i18n } from '@/locales'
import { HttpUtils } from '@/plugins/httputil'
import { RandomUtil } from '@/plugins/randomUtil'
import { useDataStore } from '@/store/modules/data'
import { createEndpoint, EpTypes, type Endpoint } from '@/types/endpoints'
import {
  clonePlain,
  findFreeWgIP,
  isRedactedWgSecret,
  isValidWgKey,
  parseWgKeypair,
} from './modalUtils'

const props = withDefaults(
  defineProps<{
    visible?: boolean
    data?: string
    id?: number
    tags?: string[]
    initialType?: string
  }>(),
  {
    visible: false,
    data: '',
    id: 0,
    tags: () => [],
    initialType: 'wireguard',
  },
)

const emit = defineEmits<{
  close: []
}>()

const dataStore = useDataStore()
const { t } = useI18n()

const epTypes = EpTypes
const epTypeItems = Object.entries(EpTypes).map(([key, value]) => ({ title: key, value }))

const endpoint = ref<Endpoint>(createEndpoint('wireguard', { tag: '' }))
const title = ref('add')
const loadingCount = ref(0)
const typeSeq = ref(0)

const loading = computed<boolean>(() => loadingCount.value > 0)

function beginLoading(): void {
  loadingCount.value++
}

function endLoading(): void {
  loadingCount.value = Math.max(0, loadingCount.value - 1)
}

async function genWgKey(): Promise<{ private_key: string; public_key: string }> {
  beginLoading()
  try {
    const msg = await HttpUtils.post('api/keypairs', { k: 'wireguard' })
    const result = msg.success ? parseWgKeypair(msg.obj) : { private_key: '', public_key: '' }
    if (!msg.success || !result.private_key || !result.public_key) {
      if (msg.success || !msg.msg) {
        const detail = Array.isArray(msg.obj)
          ? msg.obj.join(' ').trim()
          : String(msg.obj ?? '').trim()
        push.error({
          title: i18n.global.t('failed'),
          message: detail || i18n.global.t('failed'),
        })
      }
      return { private_key: '', public_key: '' }
    }
    return result
  } finally {
    endLoading()
  }
}

async function changeType(): Promise<void> {
  const seq = ++typeSeq.value
  const targetType = endpoint.value.type
  // Tag change only in add endpoint
  const tag = targetType + '-' + RandomUtil.randomSeq(3)

  // Use previous data
  let prevConfig: Partial<Endpoint> = {}
  switch (targetType) {
    case EpTypes.Wireguard: {
      const wgKeys = await genWgKey()
      if (seq !== typeSeq.value || !props.visible) {
        return
      }
      const listenPort = endpoint.value.listen_port || RandomUtil.randomIntRange(10000, 60000)
      prevConfig = {
        tag,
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
        tag,
        warp_terms_accepted: false,
      }
      break
    case EpTypes.Tailscale:
      prevConfig = { tag }
      break
    default:
      break
  }
  if (seq !== typeSeq.value) {
    return
  }
  endpoint.value = clonePlain(createEndpoint(targetType, prevConfig))
}

async function updateData(endpointId: number): Promise<void> {
  typeSeq.value++
  if (endpointId > 0) {
    const newData = (props.data ? JSON.parse(props.data) : {}) as Partial<Endpoint>
    endpoint.value = clonePlain(createEndpoint(newData.type || 'wireguard', newData))
    title.value = 'edit'
  } else {
    endpoint.value = createEndpoint(props.initialType || 'wireguard', {
      tag: '',
      listen_port: RandomUtil.randomIntRange(10000, 60000),
    })
    title.value = 'add'
    await changeType()
  }
}

function closeModal(): void {
  emit('close')
}

async function saveChanges(apply = true): Promise<void> {
  if (!props.visible || loading.value) {
    return
  }

  // Check duplicate tag
  const isDuplicatedTag = dataStore.checkTag(
    'endpoint',
    endpoint.value.id ?? props.id ?? 0,
    endpoint.value.tag ?? '',
  )
  if (isDuplicatedTag) {
    return
  }

  // Save data
  beginLoading()
  try {
    const success = await dataStore.save(
      'endpoints',
      props.id === 0 ? 'new' : 'edit',
      endpoint.value,
      undefined,
      apply,
    )
    if (success) {
      closeModal()
    }
  } finally {
    endLoading()
  }
}

async function newWgKey(): Promise<void> {
  if (loading.value) {
    return
  }
  beginLoading()
  try {
    const newKeys = await genWgKey()
    if (!newKeys.private_key || !newKeys.public_key) {
      return
    }
    endpoint.value.private_key = newKeys.private_key
    endpoint.value.private_key_set = true
    if (!endpoint.value.ext) {
      endpoint.value.ext = { keys: [] }
    }
    endpoint.value.ext.public_key = newKeys.public_key
  } finally {
    endLoading()
  }
}

async function getWgPubKey(privateKey: string): Promise<void> {
  const trimmedKey = String(privateKey || '').trim()
  if (!trimmedKey || isRedactedWgSecret(trimmedKey) || loading.value) {
    return
  }
  if (!endpoint.value.ext) {
    endpoint.value.ext = { keys: [] }
  }
  beginLoading()
  try {
    const msg = await HttpUtils.post('api/keypairs', { k: 'wireguard', o: trimmedKey })
    const derivedPub = Array.isArray(msg.obj) ? String(msg.obj[0] ?? '').trim() : ''
    if (msg.success && isValidWgKey(derivedPub)) {
      endpoint.value.ext.public_key = derivedPub
    } else if (msg.success || !msg.msg) {
      push.error({
        title: i18n.global.t('failed'),
        message: derivedPub || String(msg.obj ?? '').trim() || i18n.global.t('failed'),
      })
    }
  } finally {
    endLoading()
  }
}

function findFreeIP(ipv6: boolean): string {
  return findFreeWgIP(endpoint.value, ipv6)
}

async function addWgPeer(kind = 'generated_client'): Promise<void> {
  if (endpoint.value.type !== EpTypes.Wireguard || loading.value) {
    return
  }
  if (!Array.isArray(endpoint.value.peers)) {
    endpoint.value.peers = []
  }
  if (!endpoint.value.ext) {
    endpoint.value.ext = { keys: [] }
  }
  if (!Array.isArray(endpoint.value.ext.keys)) {
    endpoint.value.ext.keys = []
  }
  if (kind === 'existing_peer') {
    if (!endpoint.value.peers.some((peer) => peer.peer_key_mode === 'generated_client')) {
      endpoint.value.client_export_enabled = false
    }
    endpoint.value.peers.push({
      name: t('types.wg.peer') + ' ' + (endpoint.value.peers.length + 1),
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
  beginLoading()
  try {
    const newKeys = await genWgKey()
    if (!newKeys.private_key || !newKeys.public_key) {
      return
    }
    endpoint.value.client_export_enabled = true
    endpoint.value.ext.keys.push(newKeys)
    const assignedIPv4 = findFreeIP(false)
    const assignedIPv6 = findFreeIP(true)
    const assignedIps = [assignedIPv4, assignedIPv6].filter(Boolean)
    const clientAllowedIps = [
      endpoint.value.tunnel_ipv4_cidr,
      endpoint.value.tunnel_ipv6_cidr,
    ].filter((cidr): cidr is string => Boolean(cidr))
    endpoint.value.peers.push({
      name: t('types.wg.peer') + ' ' + (endpoint.value.peers.length + 1),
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
      client_allowed_ips: clientAllowedIps,
      client_dns: [...(endpoint.value.default_client_dns || [])],
      client_mtu: endpoint.value.default_client_mtu || endpoint.value.mtu || 1420,
      client_keepalive: endpoint.value.default_client_keepalive || 25,
      include_ipv4: Boolean(assignedIPv4 || endpoint.value.tunnel_ipv4_cidr),
      include_ipv6: Boolean(assignedIPv6 || endpoint.value.tunnel_ipv6_cidr),
    })
  } finally {
    endLoading()
  }
}

function delWgPeer(index: number): void {
  if (endpoint.value.type !== EpTypes.Wireguard) {
    return
  }
  const peer = endpoint.value.peers?.[index]
  if (!peer) {
    return
  }
  if (Array.isArray(endpoint.value.ext?.keys) && peer.public_key) {
    endpoint.value.ext.keys = endpoint.value.ext.keys.filter(
      (key) => key.public_key !== peer.public_key,
    )
  }
  endpoint.value.peers?.splice(index, 1)
}

async function refreshWgPeerKey(index: number): Promise<void> {
  const peer = endpoint.value.peers?.[index]
  if (!peer || loading.value) {
    return
  }
  beginLoading()
  try {
    const newKeys = await genWgKey()
    if (!newKeys.private_key || !newKeys.public_key) {
      return
    }
    if (!endpoint.value.ext) {
      endpoint.value.ext = { keys: [] }
    }
    if (!Array.isArray(endpoint.value.ext.keys)) {
      endpoint.value.ext.keys = []
    }
    const indexKeys = peer.public_key
      ? endpoint.value.ext.keys.findIndex((key) => key.public_key === peer.public_key)
      : -1
    endpoint.value.ext.keys[indexKeys === -1 ? endpoint.value.ext.keys.length : indexKeys] = newKeys
    peer.public_key = newKeys.public_key
    peer.client_private_key = newKeys.private_key
    peer.client_private_key_set = true
  } finally {
    endLoading()
  }
}

watch(
  () => props.visible,
  (v) => {
    if (v) {
      void updateData(props.id)
    } else {
      typeSeq.value++
      endpoint.value = createEndpoint('wireguard', { tag: '' })
    }
  },
)
</script>
