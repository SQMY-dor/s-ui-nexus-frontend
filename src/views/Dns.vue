<template>
  <div class="sui-config-view">
    <DnsVue
      v-model="dnsModal.visible"
      :visible="dnsModal.visible"
      :index="dnsModal.index"
      :data="dnsModal.data"
      :ts-tags="tsTags"
      :rslvd-tags="rslvdTags"
      @close="closeDnsModal"
      @save="saveDnsModal"
    />
    <DnsRuleVue
      v-model="dnsRuleModal.visible"
      :visible="dnsRuleModal.visible"
      :index="dnsRuleModal.index"
      :data="dnsRuleModal.data"
      :clients="clients"
      :in-tags="inboundTags"
      :server-tags="dnsServerTags"
      :rule-sets="ruleSets"
      @close="closeDnsRuleModal"
      @save="saveDnsRuleModal"
    />
    <ConfirmDialog
      v-model="deleteDialog.visible"
      :title="$t('ui.deleteTitle')"
      :message="$t('ui.deleteConfirm')"
      :confirm-text="$t('actions.del')"
      confirm-color="error"
      icon="mdi-delete-outline"
      @confirm="confirmDelete"
    >
      <div v-if="deleteDialog.label" class="mt-3">
        <v-chip size="small" variant="tonal" color="secondary" class="sui-mono" dir="ltr">
          {{ deleteDialog.label }}
        </v-chip>
      </div>
    </ConfirmDialog>

    <!-- Action Bar -->
    <div class="sui-subview-bar mb-4">
      <div class="sui-subview-bar__actions">
        <v-btn
          type="button"
          color="primary"
          variant="flat"
          prepend-icon="mdi-plus"
          @click="showDnsModal(-1)"
        >
          {{ $t('dns.add') }}
        </v-btn>
        <v-btn
          type="button"
          color="secondary"
          variant="outlined"
          prepend-icon="mdi-filter-plus-outline"
          @click="showDnsRuleModal(-1)"
        >
          {{ $t('dns.rule.add') }}
        </v-btn>
      </div>

      <div class="sui-subview-bar__actions">
        <v-btn
          type="button"
          :color="stateChange ? 'secondary' : 'primary'"
          :variant="stateChange ? 'outlined' : 'flat'"
          prepend-icon="mdi-content-save-outline"
          :loading="loading"
          :disabled="stateChange"
          @click="saveConfig"
        >
          {{ $t('actions.save') }}
        </v-btn>
      </div>
    </div>

    <!-- DNS General Settings -->
    <v-card class="mb-4">
      <v-card-text class="pa-4 pa-sm-5">
        <div class="sui-section-header">
          <span>{{ $t('pages.basics') }}</span>
        </div>

        <v-row>
          <v-col cols="12" sm="6" md="3">
            <v-select
              v-model="finalDns"
              hide-details
              :label="$t('dns.final')"
              :items="[{ title: $t('dns.firstServer'), value: '' }, ...dnsServerTags]"
            />
          </v-col>
          <v-col cols="12" sm="6" md="3">
            <v-select
              v-model="dns.strategy"
              hide-details
              :label="$t('dns.domainStrategy')"
              clearable
              :items="['prefer_ipv4', 'prefer_ipv6', 'ipv4_only', 'ipv6_only']"
              @click:clear="delete dns.strategy"
            />
          </v-col>
          <v-col cols="12" sm="6" md="3">
            <v-text-field
              v-model="dns.client_subnet"
              hide-details
              clearable
              dir="ltr"
              class="sui-mono-input"
              :label="$t('dns.rule.action.clientSubnet')"
              @click:clear="delete dns.client_subnet"
            />
          </v-col>
          <v-col cols="12" sm="6" md="3">
            <v-text-field
              v-model.number="dns.cache_capacity"
              type="number"
              min="1024"
              hide-details
              clearable
              class="sui-num"
              :label="$t('dns.cacheCapacity')"
              @click:clear="delete dns.cache_capacity"
            />
          </v-col>
        </v-row>

        <v-row class="mt-2">
          <v-col cols="12" sm="6" md="3">
            <v-switch
              v-model="dns.disable_cache"
              color="primary"
              hide-details
              :label="$t('dns.disableCache')"
            />
          </v-col>
          <v-col cols="12" sm="6" md="3">
            <v-switch
              v-model="dns.disable_expire"
              color="primary"
              hide-details
              :label="$t('dns.disableExpire')"
            />
          </v-col>
          <v-col cols="12" sm="6" md="3">
            <v-switch
              v-model="dns.independent_cache"
              color="primary"
              hide-details
              :label="$t('dns.independentCache')"
            />
          </v-col>
          <v-col cols="12" sm="6" md="3">
            <v-switch
              v-model="dns.reverse_mapping"
              color="primary"
              hide-details
              :label="$t('dns.reverseMapping')"
            />
          </v-col>
        </v-row>
      </v-card-text>
    </v-card>

    <!-- DNS Servers Table -->
    <v-card class="mb-4">
      <v-card-text class="pa-4 pa-sm-5">
        <div class="sui-section-header">
          <div class="d-flex align-center ga-2">
            <span>{{ $t('dns.title') }}</span>
            <v-chip size="x-small" variant="tonal" color="secondary" class="sui-num">
              {{ dnsServers.length }}
            </v-chip>
          </div>
        </div>

        <EmptyState
          v-if="dnsServers.length === 0"
          icon="mdi-dns-outline"
          :title="$t('ui.noItems')"
          :description="$t('ui.noItemsHint')"
          :action-text="$t('dns.add')"
          @action="showDnsModal(-1)"
        />

        <div v-else class="sui-table-wrap">
          <v-table density="comfortable" hover class="sui-rules-table">
            <thead>
              <tr>
                <th>{{ $t('objects.tag') }}</th>
                <th>{{ $t('type') }}</th>
                <th>{{ $t('dns.server') }}</th>
                <th>{{ $t('in.port') }}</th>
                <th>{{ $t('objects.tls') }}</th>
                <th class="text-end">{{ $t('actions.action') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(item, index) in dnsServers" :key="dnsServerRowKey(item, index)">
                <td>
                  <div class="d-flex flex-wrap align-center ga-2">
                    <span class="sui-mono font-weight-medium" dir="ltr">
                      {{ item.tag || '-' }}
                    </span>
                    <v-chip
                      v-if="item.tag && item.tag === dns.final"
                      size="x-small"
                      variant="outlined"
                      color="primary"
                    >
                      {{ $t('dns.final') }}
                    </v-chip>
                  </div>
                </td>
                <td>
                  <v-chip
                    size="x-small"
                    variant="outlined"
                    :color="dnsTypeColor(item.type)"
                    class="sui-mono"
                  >
                    {{ item.type }}
                  </v-chip>
                </td>
                <td>
                  <span class="sui-mono" dir="ltr">{{ formatDnsServerAddress(item) }}</span>
                </td>
                <td>
                  <span class="sui-mono sui-num" dir="ltr">{{ item.server_port ?? '-' }}</span>
                </td>
                <td>
                  <v-chip
                    v-if="hasOwnTls(item)"
                    size="x-small"
                    :variant="item.tls?.enabled ? 'outlined' : 'tonal'"
                    :color="item.tls?.enabled ? 'primary' : 'secondary'"
                  >
                    {{ $t(item.tls?.enabled ? 'enable' : 'disable') }}
                  </v-chip>
                  <span v-else class="text-medium-emphasis">-</span>
                </td>
                <td class="text-end">
                  <div class="sui-row-actions">
                    <v-tooltip location="top" :text="$t('actions.edit')">
                      <template #activator="{ props: tipProps }">
                        <v-btn
                          v-bind="tipProps"
                          type="button"
                          icon="mdi-pencil-outline"
                          variant="text"
                          size="small"
                          density="comfortable"
                          :aria-label="$t('actions.edit')"
                          @click="showDnsModal(index)"
                        />
                      </template>
                    </v-tooltip>
                    <v-tooltip location="top" :text="$t('actions.del')">
                      <template #activator="{ props: tipProps }">
                        <v-btn
                          v-bind="tipProps"
                          type="button"
                          icon="mdi-delete-outline"
                          variant="text"
                          size="small"
                          density="comfortable"
                          color="error"
                          :aria-label="$t('actions.del')"
                          @click="promptDeleteServer(index, item.tag)"
                        />
                      </template>
                    </v-tooltip>
                  </div>
                </td>
              </tr>
            </tbody>
          </v-table>
        </div>
      </v-card-text>
    </v-card>

    <!-- DNS Rules Table -->
    <v-card>
      <v-card-text class="pa-4 pa-sm-5">
        <div class="sui-section-header">
          <div class="d-flex align-center ga-2">
            <span>{{ $t('dns.rule.title') }}</span>
            <v-chip size="x-small" variant="tonal" color="secondary" class="sui-num">
              {{ dnsRules.length }}
            </v-chip>
          </div>
          <span v-if="dnsRules.length > 1" class="sui-drag-hint text-caption text-medium-emphasis">
            <v-icon icon="mdi-drag-vertical" size="14" class="me-1" aria-hidden="true" />
            {{ $t('ui.dragToReorder') }}
          </span>
        </div>

        <EmptyState
          v-if="dnsRules.length === 0"
          icon="mdi-filter-variant"
          :title="$t('ui.noItems')"
          :description="$t('ui.noItemsHint')"
          :action-text="$t('dns.rule.add')"
          @action="showDnsRuleModal(-1)"
        />

        <div v-else class="sui-table-wrap">
          <v-table density="comfortable" hover class="sui-rules-table">
            <thead>
              <tr>
                <th class="sui-col-order">#</th>
                <th class="sui-col-type">{{ $t('type') }}</th>
                <th class="sui-col-matchers">{{ $t('pages.rules') }}</th>
                <th class="sui-col-action-chip">{{ $t('admin.action') }}</th>
                <th class="sui-col-target">{{ $t('dns.server') }}</th>
                <th class="sui-col-actions text-end">{{ $t('actions.action') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(item, index) in dnsRules"
                :key="dnsRuleRowKey(item, index)"
                :draggable="true"
                :class="{
                  'sui-row-dragging': draggedItemIndex === index,
                  'sui-row-drop-target': dragOverIndex === index && draggedItemIndex !== index,
                }"
                class="sui-draggable-row"
                @dragstart="onDragStart(index)"
                @dragover.prevent="onDragOver(index)"
                @dragleave="onDragLeave(index)"
                @drop="onDrop(index)"
                @dragend="onDragEnd"
              >
                <td class="sui-col-order">
                  <div class="sui-order-cell">
                    <v-icon
                      icon="mdi-drag-vertical"
                      size="18"
                      class="sui-drag-grip text-medium-emphasis"
                      aria-hidden="true"
                    />
                    <span class="sui-num font-weight-medium">{{ index + 1 }}</span>
                  </div>
                </td>

                <td class="sui-col-type">
                  <div class="d-flex flex-wrap align-center ga-1">
                    <v-chip
                      size="x-small"
                      :variant="item.type !== undefined ? 'outlined' : 'tonal'"
                      :color="item.type !== undefined ? 'info' : 'secondary'"
                    >
                      {{
                        item.type !== undefined
                          ? `${$t('rule.logical')} (${item.mode ?? ''})`
                          : $t('rule.simple')
                      }}
                    </v-chip>
                    <v-chip v-if="item.invert" size="x-small" variant="outlined" color="warning">
                      {{ $t('rule.invert') }}
                    </v-chip>
                  </div>
                </td>

                <td class="sui-col-matchers">
                  <div class="sui-matcher-list" dir="ltr">
                    <template v-if="summarizeDnsRuleMatchers(item).length > 0">
                      <v-chip
                        v-for="(token, tIdx) in summarizeDnsRuleMatchers(item).slice(0, 3)"
                        :key="tIdx"
                        size="x-small"
                        variant="tonal"
                        color="secondary"
                        class="sui-mono sui-matcher-chip"
                        :title="token"
                      >
                        <span class="text-truncate">{{ token }}</span>
                      </v-chip>
                      <v-tooltip
                        v-if="summarizeDnsRuleMatchers(item).length > 3"
                        location="top"
                        :text="summarizeDnsRuleMatchers(item).slice(3).join(' · ')"
                      >
                        <template #activator="{ props: tipProps }">
                          <v-chip
                            v-bind="tipProps"
                            size="x-small"
                            variant="outlined"
                            color="secondary"
                            class="sui-num"
                          >
                            +{{ summarizeDnsRuleMatchers(item).length - 3 }}
                          </v-chip>
                        </template>
                      </v-tooltip>
                    </template>
                    <span v-else class="text-medium-emphasis sui-num">
                      {{ dnsRuleMatcherCount(item) }}
                    </span>
                  </div>
                </td>

                <td class="sui-col-action-chip">
                  <v-chip
                    size="x-small"
                    variant="outlined"
                    :color="dnsActionColor(item.action)"
                    class="sui-mono"
                  >
                    {{ item.action || 'route' }}
                  </v-chip>
                </td>

                <td class="sui-col-target">
                  <v-chip
                    v-if="item.server"
                    size="x-small"
                    variant="outlined"
                    color="primary"
                    class="sui-mono"
                    dir="ltr"
                  >
                    {{ item.server }}
                  </v-chip>
                  <span v-else class="text-medium-emphasis">-</span>
                </td>

                <td class="sui-col-actions text-end">
                  <div class="sui-row-actions">
                    <v-btn
                      type="button"
                      icon="mdi-arrow-up"
                      variant="text"
                      size="small"
                      density="comfortable"
                      :disabled="index === 0"
                      :aria-label="$t('ui.dragToReorder')"
                      @click="moveDnsRule(index, index - 1)"
                    />
                    <v-btn
                      type="button"
                      icon="mdi-arrow-down"
                      variant="text"
                      size="small"
                      density="comfortable"
                      :disabled="index === dnsRules.length - 1"
                      :aria-label="$t('ui.dragToReorder')"
                      @click="moveDnsRule(index, index + 1)"
                    />
                    <v-tooltip location="top" :text="$t('actions.edit')">
                      <template #activator="{ props: tipProps }">
                        <v-btn
                          v-bind="tipProps"
                          type="button"
                          icon="mdi-pencil-outline"
                          variant="text"
                          size="small"
                          density="comfortable"
                          :aria-label="$t('actions.edit')"
                          @click="showDnsRuleModal(index)"
                        />
                      </template>
                    </v-tooltip>
                    <v-tooltip location="top" :text="$t('actions.del')">
                      <template #activator="{ props: tipProps }">
                        <v-btn
                          v-bind="tipProps"
                          type="button"
                          icon="mdi-delete-outline"
                          variant="text"
                          size="small"
                          density="comfortable"
                          color="error"
                          :aria-label="$t('actions.del')"
                          @click="promptDeleteRule(index)"
                        />
                      </template>
                    </v-tooltip>
                  </div>
                </td>
              </tr>
            </tbody>
          </v-table>
        </div>
      </v-card-text>
    </v-card>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import DnsVue from '@/layouts/modals/Dns.vue'
import DnsRuleVue from '@/layouts/modals/DnsRule.vue'
import { FindDiff } from '@/plugins/utils'
import { useDataStore } from '@/store/modules/data'
import { actionDnsRuleKeys, type DnsServer, type dnsRule } from '@/types/dns'

interface DnsRuleEntry {
  id?: string | number
  type?: string
  mode?: string
  invert?: boolean
  action?: string
  server?: string
  rules?: Record<string, unknown>[]
  [key: string]: unknown
}

interface DnsState {
  servers: DnsServer[]
  rules: DnsRuleEntry[]
  final?: string
  strategy?: string
  client_subnet?: string
  cache_capacity?: number
  disable_cache?: boolean
  disable_expire?: boolean
  independent_cache?: boolean
  reverse_mapping?: boolean
  [key: string]: unknown
}

interface TaggedResource {
  tag?: string
  type?: string
  listen_port?: number
}

interface NamedClient {
  name?: string
}

const dataStore = useDataStore()

const cloneDns = (rawDns: unknown): DnsState => {
  const copy =
    rawDns && typeof rawDns === 'object'
      ? (JSON.parse(JSON.stringify(rawDns)) as Partial<DnsState>)
      : {}
  return {
    ...copy,
    servers: Array.isArray(copy.servers) ? copy.servers : [],
    rules: Array.isArray(copy.rules) ? copy.rules : [],
  }
}

const dns = ref<DnsState>({ servers: [], rules: [] })
const oldDns = ref<DnsState>({ servers: [], rules: [] })
const initialized = ref(false)
const loading = ref(false)

const syncFromStore = (cfg: unknown): void => {
  const rawDns = cfg && typeof cfg === 'object' ? (cfg as Record<string, unknown>).dns : undefined
  const snapshot = cloneDns(rawDns)
  dns.value = JSON.parse(JSON.stringify(snapshot)) as DnsState
  oldDns.value = JSON.parse(JSON.stringify(snapshot)) as DnsState
}

const ensureDnsStructure = (): void => {
  if (!dns.value || typeof dns.value !== 'object') {
    dns.value = { servers: [], rules: [] }
  }
  if (!Array.isArray(dns.value.servers)) {
    dns.value.servers = []
  }
  if (!Array.isArray(dns.value.rules)) {
    dns.value.rules = []
  }
}

watch(
  () => [dataStore.lastLoad, dataStore.config] as const,
  ([lastLoad, cfg]) => {
    if (lastLoad === 0) {
      if (!initialized.value) {
        loading.value = true
      }
      return
    }
    if (!initialized.value || FindDiff.deepCompare(dns.value, oldDns.value)) {
      syncFromStore(cfg)
      initialized.value = true
    }
    loading.value = false
  },
  { immediate: true },
)

const tsTags = computed<string[]>(() => {
  const endpoints = (dataStore.endpoints as TaggedResource[] | undefined) ?? []
  return endpoints
    .filter((e) => e.type === 'tailscale')
    .map((e) => e.tag)
    .filter((tag): tag is string => Boolean(tag))
})

const rslvdTags = computed<string[]>(() => {
  const services = (dataStore.services as TaggedResource[] | undefined) ?? []
  return services
    .filter((e) => e.type === 'resolved')
    .map((e) => e.tag)
    .filter((tag): tag is string => Boolean(tag))
})

const clients = computed<string[]>(() => {
  const list = (dataStore.clients as NamedClient[] | undefined) ?? []
  return list.map((c) => c.name).filter((name): name is string => Boolean(name))
})

const stateChange = computed<boolean>(() => FindDiff.deepCompare(dns.value, oldDns.value))

const saveConfig = async (): Promise<void> => {
  if (loading.value) {
    return
  }
  loading.value = true
  try {
    ensureDnsStructure()
    const nextConfig = JSON.parse(JSON.stringify(dataStore.config ?? {})) as Record<string, unknown>
    nextConfig.dns = JSON.parse(JSON.stringify(dns.value))
    const success = await dataStore.save('config', 'set', nextConfig)
    if (success) {
      syncFromStore(dataStore.config)
    }
  } finally {
    loading.value = false
  }
}

const inboundTags = computed<string[]>(() => {
  const inbounds = (dataStore.inbounds as TaggedResource[] | undefined) ?? []
  const endpoints = (dataStore.endpoints as TaggedResource[] | undefined) ?? []
  return [
    ...inbounds.map((o) => o.tag).filter((tag): tag is string => Boolean(tag)),
    ...endpoints
      .filter((e) => (e.listen_port ?? 0) > 0)
      .map((e) => e.tag)
      .filter((tag): tag is string => Boolean(tag)),
  ]
})

const dnsServers = computed<DnsServer[]>(() =>
  Array.isArray(dns.value?.servers) ? dns.value.servers : [],
)

const dnsServerTags = computed<string[]>(() =>
  dnsServers.value
    .map((s) => s.tag)
    .filter((tag): tag is string => typeof tag === 'string' && tag.length > 0),
)

const finalDns = computed<string>({
  get: () => dns.value?.final ?? '',
  set: (v: string) => {
    ensureDnsStructure()
    dns.value.final = v.length > 0 ? v : undefined
  },
})

const dnsRules = computed<DnsRuleEntry[]>(() =>
  Array.isArray(dns.value?.rules) ? dns.value.rules : [],
)

const ruleSets = computed<string[]>(() => {
  const routeCfg = (dataStore.config as { route?: { rule_set?: TaggedResource[] } } | undefined)
    ?.route
  return (routeCfg?.rule_set ?? []).map((r) => r.tag).filter((tag): tag is string => Boolean(tag))
})

const hasOwnTls = (item: DnsServer): boolean => Object.hasOwn(item, 'tls')

const dnsServerRowKey = (item: DnsServer, index: number): string => {
  if (item.tag) {
    return item.tag
  }
  const rawId = item.id
  if (typeof rawId === 'string' || typeof rawId === 'number') {
    return String(rawId)
  }
  return `dns-server-${index}`
}

const formatDnsServerAddress = (item: DnsServer): string => {
  if (item.server) {
    return item.server
  }
  if (item.inet4_range || item.inet6_range) {
    return [item.inet4_range, item.inet6_range].filter(Boolean).join(', ')
  }
  if (Array.isArray(item.path) && item.path.length > 0) {
    return item.path.join(', ')
  }
  if (typeof item.path === 'string' && item.path.length > 0) {
    return item.path
  }
  if (item.endpoint) {
    return item.endpoint
  }
  if (item.service) {
    return item.service
  }
  return '-'
}

const dnsTypeColor = (type?: string): string => {
  if (type === 'https' || type === 'h3' || type === 'tls' || type === 'quic') {
    return 'primary'
  }
  if (type === 'udp' || type === 'tcp') {
    return 'info'
  }
  return 'secondary'
}

const dnsActionColor = (action?: string): string => {
  if (action === 'reject') {
    return 'error'
  }
  if (action === 'predefined') {
    return 'info'
  }
  if (action === 'route-options') {
    return 'warning'
  }
  return 'primary'
}

const dnsRuleRowKey = (item: DnsRuleEntry, index: number): string => {
  if (item.id !== undefined && item.id !== null) {
    return String(item.id)
  }
  return `dns-rule-${index}`
}

const formatMatcherValue = (key: string, val: unknown): string => {
  if (Array.isArray(val)) {
    const preview = val.slice(0, 2).join(', ')
    return val.length > 2 ? `${key}: ${preview} (+${val.length - 2})` : `${key}: ${preview}`
  }
  if (typeof val === 'boolean') {
    return val ? key : `!${key}`
  }
  return `${key}: ${String(val)}`
}

const summarizeDnsRuleMatchers = (item: DnsRuleEntry): string[] => {
  if (!item || typeof item !== 'object') {
    return []
  }
  if (Array.isArray(item.rules)) {
    const tokens: string[] = []
    for (const sub of item.rules) {
      if (!sub || typeof sub !== 'object') {
        continue
      }
      for (const [k, v] of Object.entries(sub)) {
        if (
          actionDnsRuleKeys.includes(k) ||
          k === 'id' ||
          v === undefined ||
          v === null ||
          v === false
        ) {
          continue
        }
        if (Array.isArray(v) && v.length === 0) {
          continue
        }
        tokens.push(formatMatcherValue(k, v))
      }
    }
    return tokens
  }
  const tokens: string[] = []
  for (const [k, v] of Object.entries(item)) {
    if (
      actionDnsRuleKeys.includes(k) ||
      k === 'id' ||
      k === 'type' ||
      k === 'mode' ||
      v === undefined ||
      v === null ||
      v === false
    ) {
      continue
    }
    if (Array.isArray(v) && v.length === 0) {
      continue
    }
    tokens.push(formatMatcherValue(k, v))
  }
  return tokens
}

const dnsRuleMatcherCount = (item: DnsRuleEntry): number => {
  if (Array.isArray(item?.rules)) {
    return item.rules.length
  }
  return Object.keys(item ?? {}).filter((r) => !actionDnsRuleKeys.includes(r) && r !== 'id').length
}

const dnsModal = ref({
  visible: false,
  index: -1,
  data: '',
})

const showDnsModal = (index: number): void => {
  if (index !== -1 && (index < 0 || index >= dnsServers.value.length)) {
    return
  }
  dnsModal.value.index = index
  dnsModal.value.data = index === -1 ? '' : JSON.stringify(dnsServers.value[index])
  dnsModal.value.visible = true
}

const closeDnsModal = (): void => {
  dnsModal.value.visible = false
}

const saveDnsModal = (data: DnsServer): void => {
  ensureDnsStructure()
  if (dnsModal.value.index === -1) {
    dns.value.servers.push(data)
  } else if (dnsModal.value.index >= 0 && dnsModal.value.index < dns.value.servers.length) {
    dns.value.servers[dnsModal.value.index] = data
  }
  dnsModal.value.visible = false
}

const dnsRuleModal = ref({
  visible: false,
  index: -1,
  data: '',
})

const showDnsRuleModal = (index: number): void => {
  if (index !== -1 && (index < 0 || index >= dnsRules.value.length)) {
    return
  }
  dnsRuleModal.value.index = index
  dnsRuleModal.value.data = index === -1 ? '' : JSON.stringify(dnsRules.value[index])
  dnsRuleModal.value.visible = true
}

const closeDnsRuleModal = (): void => {
  dnsRuleModal.value.visible = false
}

const saveDnsRuleModal = (data: dnsRule | DnsRuleEntry): void => {
  ensureDnsStructure()
  const entry = data as DnsRuleEntry
  if (dnsRuleModal.value.index === -1) {
    dns.value.rules.push(entry)
  } else if (dnsRuleModal.value.index >= 0 && dnsRuleModal.value.index < dns.value.rules.length) {
    dns.value.rules[dnsRuleModal.value.index] = entry
  }
  dnsRuleModal.value.visible = false
}

const deleteDialog = ref<{
  visible: boolean
  kind: 'server' | 'rule'
  index: number
  label: string
}>({
  visible: false,
  kind: 'server',
  index: -1,
  label: '',
})

const promptDeleteServer = (index: number, tag?: string): void => {
  if (index < 0 || index >= dnsServers.value.length) {
    return
  }
  deleteDialog.value = {
    visible: true,
    kind: 'server',
    index,
    label: tag || `#${index + 1}`,
  }
}

const promptDeleteRule = (index: number): void => {
  if (index < 0 || index >= dnsRules.value.length) {
    return
  }
  const item = dnsRules.value[index]
  deleteDialog.value = {
    visible: true,
    kind: 'rule',
    index,
    label: `#${index + 1} · ${item?.action || 'route'}${item?.server ? ` → ${item.server}` : ''}`,
  }
}

const confirmDelete = (): void => {
  ensureDnsStructure()
  const { kind, index } = deleteDialog.value
  const list = kind === 'server' ? dns.value.servers : dns.value.rules
  if (index >= 0 && index < list.length) {
    list.splice(index, 1)
  }
  deleteDialog.value.visible = false
}

const moveDnsRule = (fromIndex: number, toIndex: number): void => {
  ensureDnsStructure()
  const list = dns.value.rules
  if (
    fromIndex < 0 ||
    fromIndex >= list.length ||
    toIndex < 0 ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return
  }
  const [moved] = list.splice(fromIndex, 1)
  if (moved !== undefined) {
    list.splice(toIndex, 0, moved)
  }
}

const draggedItemIndex = ref<number | null>(null)
const dragOverIndex = ref<number | null>(null)

const onDragStart = (index: number): void => {
  draggedItemIndex.value = index
}

const onDragOver = (index: number): void => {
  dragOverIndex.value = index
}

const onDragLeave = (index: number): void => {
  if (dragOverIndex.value === index) {
    dragOverIndex.value = null
  }
}

const onDrop = (index: number): void => {
  if (draggedItemIndex.value !== null && draggedItemIndex.value !== index) {
    moveDnsRule(draggedItemIndex.value, index)
  }
  draggedItemIndex.value = null
  dragOverIndex.value = null
}

const onDragEnd = (): void => {
  draggedItemIndex.value = null
  dragOverIndex.value = null
}
</script>

<style scoped>
.sui-config-view {
  inline-size: 100%;
}

.sui-subview-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px var(--sui-space-3, 12px);
}

.sui-subview-bar__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sui-space-2, 8px);
}

.sui-drag-hint {
  display: inline-flex;
  align-items: center;
  text-transform: none;
  letter-spacing: 0;
  font-weight: 400;
}

.sui-rules-table th {
  white-space: nowrap;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: rgb(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.sui-col-order {
  inline-size: 72px;
  white-space: nowrap;
}

.sui-col-type {
  white-space: nowrap;
}

.sui-col-matchers {
  min-inline-size: 220px;
}

.sui-col-action-chip,
.sui-col-target,
.sui-col-actions {
  white-space: nowrap;
}

.sui-order-cell {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.sui-drag-grip {
  cursor: grab;
}

.sui-draggable-row {
  transition: background-color var(--sui-duration-fast, 140ms) var(--sui-easing-standard, ease);
}

.sui-row-dragging {
  opacity: 0.48;
}

.sui-row-drop-target {
  background-color: rgb(var(--v-theme-primary), 0.08);
}

.sui-matcher-list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sui-space-1, 4px);
}

.sui-matcher-chip {
  max-inline-size: 260px;
}

.sui-row-actions {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 2px;
}

:deep(.sui-mono-input input) {
  font-family: var(--sui-font-mono);
  font-size: 0.875rem;
}
</style>
