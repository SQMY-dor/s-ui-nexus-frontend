<template>
  <div class="sui-view">
    <OutboundVue
      :id="modal.id"
      v-model="modal.visible"
      :visible="modal.visible"
      :data="modal.data"
      :tags="outboundTags"
      @close="closeModal"
    />
    <OutboundBulk
      v-model="bulkModal.visible"
      :visible="bulkModal.visible"
      :outbound-tags="outboundTags"
      @close="closeBulkModal"
    />
    <Stats
      v-model="stats.visible"
      :visible="stats.visible"
      :resource="stats.resource"
      :tag="stats.tag"
      @close="closeStats"
    />
    <ConfirmDialog
      v-model="deleteDialog.visible"
      :title="$t('ui.deleteTitle')"
      :message="$t('ui.deleteConfirm')"
      :confirm-text="$t('actions.del')"
      confirm-color="error"
      icon="mdi-delete-outline"
      :loading="deleteDialog.loading"
      @confirm="confirmDelete"
    >
      <div v-if="deleteDialog.tag" class="mt-3">
        <v-chip size="small" variant="tonal" color="secondary" class="sui-mono" dir="ltr">
          {{ deleteDialog.tag }}
        </v-chip>
      </div>
    </ConfirmDialog>

    <PageHeader
      v-model:search="search"
      :title="$t('pages.outbounds')"
      :count="filteredOutbounds.length"
      searchable
    >
      <template #actions>
        <v-btn
          type="button"
          color="primary"
          variant="flat"
          prepend-icon="mdi-plus"
          @click="showModal(0)"
        >
          {{ $t('actions.add') }}
        </v-btn>
        <v-btn
          type="button"
          color="secondary"
          variant="outlined"
          prepend-icon="mdi-playlist-plus"
          @click="showBulkModal"
        >
          {{ $t('actions.addbulk') }}
        </v-btn>
        <v-btn
          type="button"
          color="secondary"
          variant="outlined"
          prepend-icon="mdi-speedometer"
          :loading="testingAll"
          :disabled="testingAll || outbounds.length === 0"
          @click="checkAllOutbounds"
        >
          {{ $t('actions.testAll') }}
        </v-btn>
      </template>
    </PageHeader>

    <div v-if="typeFilters.length > 1" class="sui-filter-bar mb-4">
      <v-btn
        type="button"
        size="small"
        :variant="selectedType === 'all' ? 'flat' : 'tonal'"
        :color="selectedType === 'all' ? 'primary' : 'secondary'"
        @click="selectedType = 'all'"
      >
        {{ $t('all') }}
        <span class="sui-num ms-1">({{ outbounds.length }})</span>
      </v-btn>
      <v-btn
        v-for="entry in typeFilters"
        :key="entry.type"
        type="button"
        size="small"
        :variant="selectedType === entry.type ? 'flat' : 'tonal'"
        :color="selectedType === entry.type ? 'primary' : 'secondary'"
        class="sui-mono"
        @click="selectedType = entry.type"
      >
        {{ entry.type }}
        <span class="sui-num ms-1">({{ entry.count }})</span>
      </v-btn>
    </div>

    <EmptyState
      v-if="filteredOutbounds.length === 0"
      icon="mdi-export-variant"
      :title="$t('ui.noItems')"
      :description="$t('ui.noItemsHint')"
      :action-text="outbounds.length === 0 ? $t('actions.add') : undefined"
      @action="showModal(0)"
    />

    <v-row v-else>
      <v-col
        v-for="item in filteredOutbounds"
        :key="itemTag(item)"
        cols="12"
        sm="6"
        md="6"
        lg="4"
        xl="3"
      >
        <v-card class="sui-resource-card sui-outbound-card d-flex flex-column h-100">
          <div class="sui-card-header">
            <div class="sui-card-header__main">
              <div class="sui-card-tag sui-mono text-truncate" dir="ltr" :title="itemTag(item)">
                {{ itemTag(item) }}
              </div>
              <div class="sui-card-badges">
                <v-chip
                  size="x-small"
                  variant="outlined"
                  :color="protocolColor(item.type)"
                  class="sui-mono"
                >
                  {{ item.type }}
                </v-chip>
                <v-chip
                  v-if="onlines.includes(itemTag(item))"
                  size="x-small"
                  variant="flat"
                  color="success"
                >
                  {{ $t('online') }}
                </v-chip>
              </div>
            </div>
          </div>

          <v-divider />

          <v-card-text class="sui-card-body flex-grow-1">
            <div class="sui-kv-list">
              <div class="sui-kv-row">
                <span class="sui-kv-label">{{ $t('in.addr') }}</span>
                <span class="sui-kv-value sui-mono" dir="ltr">
                  {{ item.server ?? '-' }}
                </span>
              </div>
              <div class="sui-kv-row">
                <span class="sui-kv-label">{{ $t('in.port') }}</span>
                <span class="sui-kv-value sui-mono sui-num" dir="ltr">
                  {{ item.server_port ?? '-' }}
                </span>
              </div>
              <div
                v-if="Array.isArray(item.outbounds) && item.outbounds.length > 0"
                class="sui-kv-row"
              >
                <span class="sui-kv-label">{{ $t('pages.outbounds') }}</span>
                <span class="sui-kv-value sui-num">{{ item.outbounds.length }}</span>
              </div>
              <div class="sui-kv-row">
                <span class="sui-kv-label">{{ $t('objects.tls') }}</span>
                <span class="sui-kv-value">
                  <v-chip
                    v-if="Object.hasOwn(item, 'tls')"
                    size="x-small"
                    :variant="item.tls?.enabled ? 'outlined' : 'tonal'"
                    :color="item.tls?.enabled ? 'primary' : 'secondary'"
                  >
                    {{ $t(item.tls?.enabled ? 'enable' : 'disable') }}
                  </v-chip>
                  <template v-else>-</template>
                </span>
              </div>
              <div class="sui-kv-row sui-kv-row--center">
                <span class="sui-kv-label">{{ $t('out.delay') }}</span>
                <div class="sui-delay-cell">
                  <template v-if="checkResults[itemTag(item)]?.loading === false">
                    <v-chip
                      v-if="checkResults[itemTag(item)].success"
                      size="x-small"
                      variant="outlined"
                      :color="delayColor(checkResults[itemTag(item)].data?.Delay)"
                      class="sui-num"
                    >
                      {{ checkResults[itemTag(item)].data?.Delay }}{{ $t('date.ms') }}
                    </v-chip>
                    <v-tooltip
                      v-else
                      location="top"
                      :text="checkResults[itemTag(item)].errorMessage || $t('failed')"
                    >
                      <template #activator="{ props: tipProps }">
                        <v-chip v-bind="tipProps" size="x-small" variant="outlined" color="error">
                          {{ $t('failed') }}
                        </v-chip>
                      </template>
                    </v-tooltip>
                  </template>

                  <v-tooltip location="top" :text="$t('actions.test')">
                    <template #activator="{ props: tipProps }">
                      <v-btn
                        type="button"
                        v-bind="tipProps"
                        icon="mdi-speedometer"
                        variant="text"
                        size="small"
                        density="comfortable"
                        :loading="Boolean(checkResults[itemTag(item)]?.loading)"
                        :aria-label="$t('actions.test')"
                        @click="checkOutbound(itemTag(item))"
                      />
                    </template>
                  </v-tooltip>
                </div>
              </div>
            </div>
          </v-card-text>

          <v-divider />

          <v-card-actions class="sui-card-footer">
            <v-tooltip location="top" :text="$t('actions.edit')">
              <template #activator="{ props: tipProps }">
                <v-btn
                  type="button"
                  v-bind="tipProps"
                  icon="mdi-pencil-outline"
                  variant="text"
                  size="small"
                  density="comfortable"
                  :aria-label="$t('actions.edit')"
                  @click="showModal(item.id ?? 0)"
                />
              </template>
            </v-tooltip>

            <v-tooltip location="top" :text="$t('actions.clone')">
              <template #activator="{ props: tipProps }">
                <v-btn
                  type="button"
                  v-bind="tipProps"
                  icon="mdi-content-duplicate"
                  variant="text"
                  size="small"
                  density="comfortable"
                  :loading="cloningTag === itemTag(item)"
                  :aria-label="$t('actions.clone')"
                  @click="cloneOutbound(item)"
                />
              </template>
            </v-tooltip>

            <v-tooltip v-if="dataStore.enableTraffic" location="top" :text="$t('stats.graphTitle')">
              <template #activator="{ props: tipProps }">
                <v-btn
                  type="button"
                  v-bind="tipProps"
                  icon="mdi-chart-line"
                  variant="text"
                  size="small"
                  density="comfortable"
                  :aria-label="$t('stats.graphTitle')"
                  @click="showStats(itemTag(item))"
                />
              </template>
            </v-tooltip>

            <v-spacer />

            <v-tooltip location="top" :text="$t('actions.del')">
              <template #activator="{ props: tipProps }">
                <v-btn
                  type="button"
                  v-bind="tipProps"
                  icon="mdi-delete-outline"
                  variant="text"
                  size="small"
                  density="comfortable"
                  color="error"
                  :aria-label="$t('actions.del')"
                  @click="promptDelete(itemTag(item))"
                />
              </template>
            </v-tooltip>
          </v-card-actions>
        </v-card>
      </v-col>
    </v-row>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import OutboundVue from '@/layouts/modals/Outbound.vue'
import OutboundBulk from '@/layouts/modals/OutboundBulk.vue'
import Stats from '@/layouts/modals/Stats.vue'
import { HttpUtils } from '@/plugins/httputil'
import { RandomUtil } from '@/plugins/randomUtil'
import { useDataStore } from '@/store/modules/data'
import { createOutbound, type Outbound } from '@/types/outbounds'

interface CheckOutboundPayload {
  OK?: boolean
  Delay?: number
  Error?: string
}

interface CheckResult {
  loading?: boolean
  success: boolean
  data?: CheckOutboundPayload | null
  errorMessage?: string
}

const dataStore = useDataStore()

const search = ref('')
const selectedType = ref('all')
const checkResults = ref<Record<string, CheckResult>>({})
const testingAll = ref(false)
const cloningTag = ref<string | null>(null)

const itemTag = (item: Outbound): string => item.tag ?? ''

const outbounds = computed<Outbound[]>(() => dataStore.outbounds ?? [])

const typeFilters = computed(() => {
  const counts = new Map<string, number>()
  for (const item of outbounds.value) {
    counts.set(item.type, (counts.get(item.type) ?? 0) + 1)
  }
  return Array.from(counts.entries()).map(([type, count]) => ({ type, count }))
})

const filteredOutbounds = computed<Outbound[]>(() => {
  const q = search.value.trim().toLowerCase()
  return outbounds.value.filter((item) => {
    if (selectedType.value !== 'all' && item.type !== selectedType.value) {
      return false
    }
    if (!q) {
      return true
    }
    const haystack = [
      item.tag,
      item.type,
      item.server,
      item.server_port !== null && item.server_port !== undefined ? String(item.server_port) : '',
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    return haystack.includes(q)
  })
})

const outboundTags = computed<string[]>(() => [
  ...(dataStore.outbounds ?? []).map((o) => o.tag).filter((t): t is string => Boolean(t)),
  ...(dataStore.endpoints ?? []).map((e) => e.tag).filter((t): t is string => Boolean(t)),
])

const onlines = computed<string[]>(() => dataStore.onlines?.outbound ?? [])

watch(typeFilters, (filters) => {
  if (selectedType.value !== 'all' && !filters.some((f) => f.type === selectedType.value)) {
    selectedType.value = 'all'
  }
})

const protocolColor = (type: string): string => {
  if (type === 'direct' || type === 'block') {
    return 'secondary'
  }
  if (type === 'selector' || type === 'urltest') {
    return 'info'
  }
  return 'primary'
}

const delayColor = (delay?: number): string => {
  if (delay === null || delay === undefined) {
    return 'secondary'
  }
  if (delay < 250) {
    return 'success'
  }
  if (delay < 600) {
    return 'warning'
  }
  return 'error'
}

const checkOutbound = async (tag: string): Promise<void> => {
  if (!tag || checkResults.value[tag]?.loading) {
    return
  }
  checkResults.value = { ...checkResults.value, [tag]: { loading: true, success: false } }
  try {
    const msg = await HttpUtils.get<CheckOutboundPayload>('api/checkOutbound', { tag })
    const success = Boolean(msg.success && msg.obj?.OK)
    const errorMessage = success ? undefined : (msg.obj?.Error ?? msg.msg ?? '')
    checkResults.value = {
      ...checkResults.value,
      [tag]: { loading: false, success, data: msg.obj ?? null, errorMessage },
    }
  } catch {
    checkResults.value = {
      ...checkResults.value,
      [tag]: { loading: false, success: false, data: null, errorMessage: '' },
    }
  }
}

const MAX_CONCURRENT_CHECKS = 5

const checkAllOutbounds = async (): Promise<void> => {
  if (testingAll.value) {
    return
  }
  const list = filteredOutbounds.value.length > 0 ? filteredOutbounds.value : outbounds.value
  if (list.length === 0) {
    return
  }
  testingAll.value = true
  try {
    let cursor = 0
    const workerCount = Math.min(MAX_CONCURRENT_CHECKS, list.length)
    await Promise.all(
      Array.from({ length: workerCount }, async () => {
        while (cursor < list.length) {
          const idx = cursor++
          const tag = list[idx].tag
          if (tag) {
            await checkOutbound(tag)
          }
        }
      }),
    )
  } finally {
    testingAll.value = false
  }
}

const modal = ref({
  visible: false,
  id: 0,
  data: '',
})

const showModal = (id: number): void => {
  modal.value.id = id
  const found = id === 0 ? undefined : outbounds.value.findLast((o) => o.id === id)
  modal.value.data = found ? JSON.stringify(found) : ''
  modal.value.visible = true
}

const closeModal = (): void => {
  modal.value.visible = false
}

const bulkModal = ref({ visible: false })

const showBulkModal = (): void => {
  bulkModal.value.visible = true
}

const closeBulkModal = (): void => {
  bulkModal.value.visible = false
}

const cloneOutbound = async (item: Outbound): Promise<void> => {
  if (cloningTag.value) {
    return
  }
  cloningTag.value = itemTag(item)
  try {
    const existing = new Set(outboundTags.value)
    let newTag = `${item.type}-${RandomUtil.randomSeq(3)}`
    for (let attempt = 0; attempt < 20 && existing.has(newTag); attempt++) {
      newTag = `${item.type}-${RandomUtil.randomSeq(4)}`
    }
    const copy = JSON.parse(JSON.stringify(item)) as Partial<Outbound>
    delete copy.id
    const cloned = createOutbound(item.type, { ...copy, id: 0, tag: newTag })
    await dataStore.save('outbounds', 'new', cloned)
  } finally {
    cloningTag.value = null
  }
}

const deleteDialog = ref({
  visible: false,
  tag: '',
  loading: false,
})

const promptDelete = (tag: string): void => {
  deleteDialog.value.tag = tag
  deleteDialog.value.visible = true
}

const confirmDelete = async (): Promise<void> => {
  if (!deleteDialog.value.tag || deleteDialog.value.loading) {
    return
  }
  deleteDialog.value.loading = true
  try {
    const success = await dataStore.save('outbounds', 'del', deleteDialog.value.tag)
    if (success) {
      deleteDialog.value.visible = false
    }
  } finally {
    deleteDialog.value.loading = false
  }
}

const stats = ref({
  visible: false,
  resource: 'outbound',
  tag: '',
})

const showStats = (tag: string): void => {
  stats.value.tag = tag
  stats.value.visible = true
}

const closeStats = (): void => {
  stats.value.visible = false
}
</script>

<style scoped>
.sui-view {
  inline-size: 100%;
}

.sui-filter-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.sui-card-header {
  padding-block: 14px 12px;
  padding-inline: 16px;
}

.sui-card-header__main {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-inline-size: 0;
}

.sui-card-tag {
  font-size: 0.9375rem;
  font-weight: 600;
  line-height: 1.3;
  color: rgb(var(--v-theme-on-surface));
  text-align: start;
}

.sui-card-badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.sui-card-body {
  padding-block: 14px;
  padding-inline: 16px;
}

.sui-kv-row--center {
  align-items: center;
}

.sui-delay-cell {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  min-inline-size: 0;
}

.sui-card-footer {
  padding-block: 6px;
  padding-inline: 10px;
  min-block-size: 44px;
  gap: 2px;
}
</style>
