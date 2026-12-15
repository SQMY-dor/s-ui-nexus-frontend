<template>
  <v-dialog
    transition="dialog-bottom-transition"
    width="100%"
    max-width="880"
    @after-enter="onAfterEnter"
  >
    <v-card class="sui-modal-card" :loading="loading">
      <div class="sui-modal-header">
        <div class="d-flex align-center ga-3 min-w-0">
          <v-avatar color="primary" variant="tonal" size="34" rounded="md" class="flex-shrink-0">
            <v-icon icon="mdi-import" size="18" />
          </v-avatar>
          <div class="d-flex align-center ga-2 min-w-0">
            <div class="text-subtitle-1 font-weight-semibold text-truncate">
              {{ $t('actions.' + title) + ' ' + $t('objects.inbound') }}
            </div>
            <v-chip
              v-if="id > 0 && inbound.tag"
              size="small"
              variant="tonal"
              color="secondary"
              class="sui-mono"
            >
              {{ inbound.tag }}
            </v-chip>
          </div>
        </div>
        <div class="d-flex align-center ga-2 flex-shrink-0">
          <JsonObjectEditor v-model="inbound" />
          <v-btn
            type="button"
            icon="mdi-close"
            variant="text"
            size="small"
            :aria-label="$t('actions.close')"
            @click="closeModal"
          />
        </div>
      </div>

      <v-divider />

      <div class="sui-modal-body">
        <v-skeleton-loader
          v-if="loading"
          type="article, divider, list-item-two-line, list-item-two-line"
        />

        <div v-show="!loading">
          <div class="sui-section-header">
            <span>{{ $t('client.basics') }}</span>
          </div>

          <v-row>
            <v-col cols="12" sm="6" md="4">
              <v-select
                v-model="inbound.type"
                hide-details
                :label="$t('type')"
                :items="inTypeItems"
                @update:model-value="changeType"
              />
            </v-col>
            <v-col cols="12" sm="6" md="4">
              <v-text-field
                v-model="inbound.tag"
                class="sui-mono"
                :label="$t('objects.tag')"
                hide-details
              />
            </v-col>
            <v-col cols="12" sm="6" md="4" class="d-flex align-center">
              <v-switch v-model="enable" color="primary" :label="$t('enable')" hide-details />
            </v-col>
          </v-row>

          <v-row
            v-if="
              inbound.type !== inTypes.Tun &&
              inbound.type !== inTypes.Redirect &&
              inbound.type !== inTypes.TProxy
            "
            class="mt-2"
            align="center"
          >
            <v-col cols="12" sm="6" md="4">
              <v-text-field
                v-model.number="volumeGb"
                type="number"
                min="0"
                step="0.1"
                suffix="GiB"
                :label="$t('inbound.limit')"
                :hint="$t('inbound.limitHint')"
                persistent-hint
              />
            </v-col>
            <v-col v-if="id > 0" cols="12" sm="6" md="8">
              <div
                class="sui-usage-inline d-flex align-center justify-space-between flex-wrap ga-2"
              >
                <span dir="ltr" class="sui-num text-body-2">
                  <span class="text-medium-emphasis">{{ $t('inbound.used') }}:</span>
                  <strong class="ms-1">{{ HumanReadable.sizeFormat(usedBytes) }}</strong>
                  <span v-if="(inbound.volume ?? 0) > 0" class="text-medium-emphasis">
                    / {{ HumanReadable.sizeFormat(inbound.volume ?? 0) }}
                  </span>
                </span>
                <v-btn
                  type="button"
                  size="small"
                  variant="tonal"
                  color="warning"
                  prepend-icon="mdi-restore"
                  :loading="resetting"
                  @click="resetTraffic"
                >
                  {{ $t('inbound.resetTraffic') }}
                </v-btn>
              </div>
            </v-col>
          </v-row>

          <template v-if="HasInData.includes(inbound.type)">
            <v-tabs
              v-model="side"
              density="compact"
              align-tabs="start"
              class="mt-4 sui-inline-tabs"
            >
              <v-tab value="s">{{ $t('in.sSide') }}</v-tab>
              <v-tab value="c">{{ $t('in.cSide') }}</v-tab>
            </v-tabs>
            <v-divider class="mb-4" />
          </template>

          <v-window v-model="side" :class="{ 'mt-4': !HasInData.includes(inbound.type) }">
            <v-window-item value="s">
              <div class="d-flex flex-column ga-3">
                <Listen v-if="inbound.type !== inTypes.Tun" :data="inbound" :in-tags="inTags" />
                <Direct v-if="inbound.type === inTypes.Direct" :data="inbound" />
                <Shadowsocks
                  v-if="inbound.type === inTypes.Shadowsocks"
                  direction="in"
                  :data="inbound"
                />
                <Hysteria v-if="inbound.type === inTypes.Hysteria" direction="in" :data="inbound" />
                <Hysteria2
                  v-if="inbound.type === inTypes.Hysteria2"
                  direction="in"
                  :data="inbound"
                />
                <Naive v-if="inbound.type === inTypes.Naive" direction="in" :data="inbound" />
                <ShadowTls
                  v-if="inbound.type === inTypes.ShadowTLS"
                  direction="in"
                  :data="inbound"
                />
                <Tuic v-if="inbound.type === inTypes.TUIC" direction="in" :data="inbound" />
                <Tun v-if="inbound.type === inTypes.Tun" :data="inbound" />
                <AnyTls v-if="inbound.type === inTypes.AnyTls" :data="inbound" direction="in" />
                <TProxy v-if="inbound.type === inTypes.TProxy" :inbound="inbound" />
                <Transport v-if="Object.hasOwn(inbound, 'transport')" :data="transportInbound" />
                <Users v-if="hasUser" :clients="clients" :data="initUsers" />
                <InTls
                  v-if="HasTls.includes(inbound.type)"
                  :inbound="inbound"
                  :tls-configs="tlsConfigs"
                  :tls_id="inbound.tls_id"
                />
                <Multiplex
                  v-if="MuxAvailable.includes(inbound.type)"
                  direction="in"
                  :data="muxInbound"
                />
              </div>
            </v-window-item>

            <v-window-item value="c">
              <div class="d-flex flex-column ga-3">
                <OutJsonVue :in-data="inbound" :type="inbound.type" />
                <Multiplex
                  v-if="Object.hasOwn(inbound, 'multiplex') && inbound.out_json"
                  direction="out"
                  :data="inbound.out_json"
                />
                <Dial v-if="inbound.out_json" :dial="inbound.out_json" mode="client" />

                <div class="sui-sub-panel">
                  <div class="sui-section-header">
                    <span>{{ $t('in.multiDomain') }}</span>
                    <v-btn
                      type="button"
                      size="small"
                      variant="tonal"
                      color="primary"
                      prepend-icon="mdi-plus"
                      @click="addAddr"
                    >
                      {{ $t('actions.add') }}
                    </v-btn>
                  </div>

                  <div v-for="(addr, index) in inbound.addrs" :key="index" class="sui-addr-block">
                    <div class="d-flex align-center justify-space-between mb-2">
                      <span class="text-caption font-weight-semibold text-medium-emphasis sui-num">
                        {{ $t('in.addr') }} #{{ index + 1 }}
                      </span>
                      <v-btn
                        type="button"
                        icon="mdi-delete-outline"
                        variant="text"
                        color="error"
                        size="small"
                        :aria-label="$t('actions.del')"
                        @click="inbound.addrs?.splice(index, 1)"
                      />
                    </div>
                    <AddrVue :addr="addr" :has-tls="HasTls.includes(inbound.type)" />
                  </div>
                </div>
              </div>
            </v-window-item>
          </v-window>
        </div>
      </div>

      <v-divider />

      <div class="sui-modal-actions">
        <v-btn type="button" variant="text" @click="closeModal">
          {{ $t('actions.close') }}
        </v-btn>
        <v-btn
          type="button"
          color="primary"
          variant="flat"
          :loading="loading"
          :disabled="loading || !validate"
          @click="saveChanges"
        >
          {{ $t('actions.save') }}
        </v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AddrVue from '@/components/Addr.vue'
import Dial from '@/components/Dial.vue'
import Listen from '@/components/Listen.vue'
import Multiplex from '@/components/Multiplex.vue'
import OutJsonVue from '@/components/OutJson.vue'
import AnyTls from '@/components/protocols/AnyTls.vue'
import Direct from '@/components/protocols/Direct.vue'
import Hysteria from '@/components/protocols/Hysteria.vue'
import Hysteria2 from '@/components/protocols/Hysteria2.vue'
import Naive from '@/components/protocols/Naive.vue'
import Shadowsocks from '@/components/protocols/Shadowsocks.vue'
import ShadowTls from '@/components/protocols/ShadowTls.vue'
import TProxy from '@/components/protocols/TProxy.vue'
import Tuic from '@/components/protocols/Tuic.vue'
import Tun from '@/components/protocols/Tun.vue'
import InTls from '@/components/tls/InTLS.vue'
import Transport from '@/components/Transport.vue'
import Users from '@/components/Users.vue'
import { bindableClients, bytesToGb, gbToBytes, type PickerClient } from '@/plugins/inbounds'
import { RandomUtil } from '@/plugins/randomUtil'
import { HumanReadable } from '@/plugins/utils'
import { useDataStore } from '@/store/modules/data'
import {
  createInbound,
  InTypes,
  type Addr,
  type Inbound,
  type Shadowsocks as ShadowsocksInbound,
  type ShadowTLS,
} from '@/types/inbounds'
import { type oMultiplex } from '@/types/multiplex'
import { type tls } from '@/types/tls'
import { type Transport as TransportConfig } from '@/types/transport'
import { clonePlain, validateInbound } from './modalUtils'

const props = withDefaults(
  defineProps<{
    visible?: boolean
    id?: number
    inTags?: string[]
    tlsConfigs?: tls[]
  }>(),
  {
    visible: false,
    id: 0,
    inTags: () => [],
    tlsConfigs: () => [],
  },
)

const emit = defineEmits<{
  close: []
}>()

const dataStore = useDataStore()

const inTypes = InTypes
const inTypeItems = Object.entries(InTypes).map(([key, value]) => ({ title: key, value }))

const inboundWithUsers = [
  'mixed',
  'socks',
  'http',
  'shadowsocks',
  'vmess',
  'trojan',
  'naive',
  'hysteria',
  'shadowtls',
  'tuic',
  'hysteria2',
  'vless',
  'anytls',
]

const HasInData = [
  InTypes.SOCKS,
  InTypes.HTTP,
  InTypes.Mixed,
  InTypes.Shadowsocks,
  InTypes.VMess,
  InTypes.ShadowTLS,
  InTypes.Trojan,
  InTypes.Hysteria,
  InTypes.VLESS,
  InTypes.AnyTls,
  InTypes.TUIC,
  InTypes.Hysteria2,
  InTypes.Naive,
]

const HasTls = [
  InTypes.HTTP,
  InTypes.VMess,
  InTypes.Trojan,
  InTypes.Naive,
  InTypes.Hysteria,
  InTypes.TUIC,
  InTypes.Hysteria2,
  InTypes.VLESS,
  InTypes.AnyTls,
]

const MuxAvailable = [InTypes.VLESS, InTypes.VMess, InTypes.Trojan, InTypes.Shadowsocks]
const OnlyTLS = [InTypes.Hysteria, InTypes.Hysteria2, InTypes.TUIC, InTypes.Naive, InTypes.AnyTls]

const inbound = ref<Inbound>(clonePlain(createInbound('direct', { id: 0, tag: '' })))
const title = ref('add')
const loading = ref(false)
const loadSeq = ref(0)
const resetting = ref(false)
const side = ref('s')
const initUsers = ref<{ model: string; values: (string | number)[] }>({
  model: 'none',
  values: [],
})

const validate = computed<boolean>(() => validateInbound(inbound.value, OnlyTLS))

const muxInbound = computed<{ multiplex?: Partial<oMultiplex> }>(
  () => inbound.value as { multiplex?: Partial<oMultiplex> },
)

const transportInbound = computed<{ transport?: Partial<TransportConfig> }>(
  () => inbound.value as { transport?: Partial<TransportConfig> },
)

const clients = computed(() => {
  // @cluster clients are pushed here by an upstream master and are never
  // bound by this panel (the backend skips them too).
  const storeClients = (dataStore.clients ?? []).filter(
    (c): c is typeof c & PickerClient => typeof c.id === 'number',
  )
  return bindableClients(storeClients)
})

const enable = computed<boolean>({
  get: () => inbound.value.enable !== false,
  set: (v: boolean) => {
    inbound.value.enable = v
  },
})

const volumeGb = computed<number>({
  get: () => bytesToGb(inbound.value.volume ?? 0),
  set: (v: unknown) => {
    inbound.value.volume = gbToBytes(v)
  },
})

const usedBytes = computed<number>(() => (inbound.value.up ?? 0) + (inbound.value.down ?? 0))

const hasUser = computed<boolean>(() => {
  if (props.id > 0) {
    return false
  }
  if (!inboundWithUsers.includes(inbound.value.type)) {
    return false
  }
  if (inbound.value.type === InTypes.ShadowTLS && (inbound.value as ShadowTLS).version < 3) {
    return false
  }
  if (
    inbound.value.type === InTypes.Shadowsocks &&
    Boolean((inbound.value as ShadowsocksInbound).managed)
  ) {
    return false
  }
  return true
})

async function loadData(inboundId: number): Promise<void> {
  const seq = ++loadSeq.value
  loading.value = true
  try {
    const inboundArray = await dataStore.loadInbounds([inboundId])
    if (seq !== loadSeq.value || !props.visible) {
      return
    }
    if (inboundArray?.[0]) {
      inbound.value = clonePlain(inboundArray[0])
      if (
        HasInData.includes(inbound.value.type) &&
        (inbound.value.out_json === null || inbound.value.out_json === undefined)
      ) {
        inbound.value.out_json = {}
      }
    }
  } finally {
    if (seq === loadSeq.value) {
      loading.value = false
    }
  }
}

function updateData(inboundId: number): void {
  if (inboundId > 0) {
    void loadData(inboundId)
    title.value = 'edit'
  } else {
    loadSeq.value++
    const port = RandomUtil.randomIntRange(10000, 60000)
    inbound.value = clonePlain(
      createInbound('direct', {
        id: 0,
        tag: 'direct-' + port,
        listen: '::',
        listen_port: port,
        enable: true,
      }),
    )
    if (HasInData.includes(inbound.value.type)) {
      inbound.value.addrs = []
      inbound.value.out_json = {}
    } else {
      delete inbound.value.addrs
      delete inbound.value.out_json
    }
    title.value = 'add'
    loading.value = false
  }
  side.value = 's'
  initUsers.value = {
    model: 'none',
    values: [],
  }
}

function changeType(): void {
  if (!inbound.value.listen_port) {
    inbound.value.listen_port = RandomUtil.randomIntRange(10000, 60000)
  }
  // Tag change only in add inbound
  const tag =
    props.id > 0 ? inbound.value.tag : inbound.value.type + '-' + inbound.value.listen_port
  // The switch and the cap belong to the inbound, not its type: kept.
  const keep = { enable: inbound.value.enable ?? true, volume: inbound.value.volume ?? 0 }
  const id = inbound.value.id ?? props.id ?? 0
  const prevConfig = {
    id,
    tag: tag,
    listen: inbound.value.listen ?? '::',
    listen_port: inbound.value.listen_port,
    ...keep,
  }
  // Keep explicit `{ id, tag: tag, ...keep }` shape for Tun type switches.
  inbound.value = clonePlain(
    createInbound(
      inbound.value.type,
      inbound.value.type !== inTypes.Tun ? prevConfig : { id, tag: tag, ...keep },
    ),
  )
  if (HasInData.includes(inbound.value.type)) {
    inbound.value.addrs = []
    inbound.value.out_json = {}
  } else {
    delete inbound.value.addrs
    delete inbound.value.out_json
  }
  side.value = 's'
}

function addAddr(): void {
  if (!Array.isArray(inbound.value.addrs)) {
    inbound.value.addrs = []
  }
  const nextAddr: Addr = {
    server: location.hostname,
    server_port: inbound.value.listen_port,
  }
  inbound.value.addrs.push(nextAddr)
}

async function resetTraffic(): Promise<void> {
  if (resetting.value || loading.value) {
    return
  }
  // Zeroes the counters; an inbound the cap had switched off comes back on.
  resetting.value = true
  try {
    const success = await dataStore.save('inbounds', 'resetTraffic', inbound.value.tag)
    if (success) {
      const fresh = await dataStore.loadInbounds([inbound.value.id])
      if (fresh?.[0]) {
        inbound.value.up = fresh[0].up ?? 0
        inbound.value.down = fresh[0].down ?? 0
        inbound.value.enable = fresh[0].enable ?? true
      }
    }
  } finally {
    resetting.value = false
  }
}

function closeModal(): void {
  loadSeq.value++
  loading.value = false
  emit('close')
}

async function saveChanges(): Promise<void> {
  if (!props.visible || loading.value || !validate.value) {
    return
  }
  // Check duplicate tag
  const isDuplicatedTag = dataStore.checkTag(
    'inbound',
    inbound.value.id ?? props.id ?? 0,
    inbound.value.tag,
  )
  if (isDuplicatedTag) {
    return
  }

  // Save data
  loading.value = true
  try {
    let clientIds: number[] = []
    if (hasUser.value) {
      switch (initUsers.value.model) {
        case 'all':
          clientIds = clients.value.map((c) => c.id)
          break
        case 'group':
          clientIds = clients.value
            .filter((c) => initUsers.value.values.includes(c.group ?? ''))
            .map((c) => c.id)
          break
        case 'client':
          clientIds = initUsers.value.values.map((v) => Number(v)).filter((v) => Number.isFinite(v))
          break
        default:
          break
      }
    }
    const success = await dataStore.save(
      'inbounds',
      props.id === 0 ? 'new' : 'edit',
      inbound.value,
      clientIds,
    )
    if (success) {
      closeModal()
    }
  } finally {
    loading.value = false
  }
}

function onAfterEnter(): void {
  if (props.id > 0) {
    updateData(props.id)
  }
}

watch(
  () => props.visible,
  (newValue) => {
    if (newValue) {
      if (props.id > 0) {
        loading.value = true
      } else {
        updateData(0)
      }
    } else {
      loadSeq.value++
      loading.value = false
    }
  },
  { flush: 'sync' },
)
</script>

<style scoped>
.sui-usage-inline,
.sui-sub-panel {
  padding-block: 12px;
  padding-inline: 14px;
  border-radius: var(--sui-radius-md);
  border: 1px solid var(--sui-hairline);
  background-color: rgb(var(--v-theme-surface-light));
}

.sui-addr-block + .sui-addr-block {
  margin-block-start: 12px;
  padding-block-start: 12px;
  border-block-start: 1px solid var(--sui-hairline);
}
</style>
