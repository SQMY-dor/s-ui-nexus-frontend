<template>
  <div class="sui-access-page">
    <TlsVue
      :id="modal.id"
      v-model="modal.visible"
      :visible="modal.visible"
      :data="modal.data"
      @close="closeModal"
      @save="saveModal"
    />
    <ConfirmDialog
      v-model="deleteDialog.visible"
      :title="$t('ui.deleteTitle')"
      :message="$t('ui.deleteConfirm')"
      :confirm-text="$t('actions.del')"
      confirm-color="error"
      icon="mdi-delete-alert-outline"
      :loading="deleteDialog.loading"
      @confirm="confirmDeleteTls"
    >
      <div v-if="deleteDialog.name" class="sui-confirm-target mt-3">
        <span class="sui-mono font-weight-semibold" dir="ltr">{{ deleteDialog.name }}</span>
      </div>
    </ConfirmDialog>

    <PageHeader
      v-model:search="searchQuery"
      :title="$t('pages.tls')"
      :count="filteredTlsConfigs.length"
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
      </template>
    </PageHeader>

    <EmptyState
      v-if="tlsConfigs.length === 0"
      icon="mdi-shield-lock-outline"
      :title="$t('ui.noItems')"
      :description="$t('ui.noItemsHint')"
      :action-text="$t('actions.add')"
      @action="showModal(0)"
    />

    <EmptyState
      v-else-if="filteredTlsConfigs.length === 0"
      icon="mdi-filter-remove-outline"
      :title="$t('noData')"
      :description="$t('ui.noItemsHint')"
      :action-text="$t('reset')"
      @action="searchQuery = ''"
    />

    <v-row v-else>
      <v-col v-for="item in filteredTlsConfigs" :key="item.id" cols="12" sm="6" md="4" xl="3">
        <v-card class="sui-resource-card sui-tls-card d-flex flex-column h-100">
          <div class="sui-tls-card__header">
            <div class="sui-tls-card__title-group">
              <v-avatar
                size="34"
                rounded="md"
                variant="tonal"
                :color="isReality(item) ? 'info' : 'primary'"
                class="sui-tls-card__avatar"
              >
                <v-icon
                  :icon="isReality(item) ? 'mdi-shield-key-outline' : 'mdi-certificate-outline'"
                  size="18"
                  aria-hidden="true"
                />
              </v-avatar>
              <div class="sui-tls-card__heading">
                <div
                  class="sui-tls-card__name font-weight-semibold text-truncate"
                  :title="item.name"
                >
                  {{ item.name }}
                </div>
                <div
                  class="sui-tls-card__sni sui-mono text-caption text-medium-emphasis text-truncate"
                  dir="ltr"
                  :title="primaryServerName(item)"
                >
                  {{ primaryServerName(item) || '—' }}
                </div>
              </div>
            </div>

            <v-chip
              size="small"
              variant="tonal"
              :color="isReality(item) ? 'info' : 'primary'"
              class="flex-shrink-0"
            >
              {{ isReality(item) ? 'Reality' : 'TLS' }}
            </v-chip>
          </div>

          <div v-if="featureBadges(item).length > 0" class="sui-tls-card__badges">
            <v-chip
              v-for="badge in featureBadges(item)"
              :key="badge.key"
              size="small"
              :variant="badge.variant"
              :color="badge.color"
              :class="badge.mono ? 'sui-mono' : undefined"
            >
              {{ badge.label }}
            </v-chip>
          </div>

          <v-card-text class="sui-tls-card__body flex-grow-1">
            <dl class="sui-kv-list">
              <div class="sui-kv-row">
                <dt class="sui-kv-label">{{ $t('pages.inbounds') }}</dt>
                <dd class="sui-kv-value">
                  <template v-if="tlsInbounds(item.id).length > 0">
                    <v-tooltip location="top">
                      <template #activator="{ props: tipProps }">
                        <v-chip
                          v-bind="tipProps"
                          size="small"
                          variant="tonal"
                          color="primary"
                          class="sui-num"
                        >
                          {{ tlsInbounds(item.id).length }}
                        </v-chip>
                      </template>
                      <div dir="ltr" class="sui-mono">
                        <div v-for="tag in tlsInbounds(item.id)" :key="tag">{{ tag }}</div>
                      </div>
                    </v-tooltip>
                  </template>
                  <span v-else class="text-medium-emphasis">—</span>
                </dd>
              </div>

              <div v-if="isReality(item) && realityHandshake(item)" class="sui-kv-row">
                <dt class="sui-kv-label">{{ $t('types.shdwTls.hs') }}</dt>
                <dd
                  class="sui-kv-value sui-mono text-truncate"
                  dir="ltr"
                  :title="realityHandshake(item)"
                >
                  {{ realityHandshake(item) }}
                </dd>
              </div>

              <div v-if="isReality(item) && item.client?.reality?.public_key" class="sui-kv-row">
                <dt class="sui-kv-label">{{ $t('tls.pubKey') }}</dt>
                <dd class="sui-kv-value">
                  <v-tooltip location="top" :text="item.client.reality.public_key">
                    <template #activator="{ props: tipProps }">
                      <span v-bind="tipProps" class="sui-mono sui-fingerprint" dir="ltr">
                        {{ truncateMono(item.client.reality.public_key, 16) }}
                      </span>
                    </template>
                  </v-tooltip>
                </dd>
              </div>

              <div v-if="!isReality(item) && item.server?.certificate_path" class="sui-kv-row">
                <dt class="sui-kv-label">{{ $t('tls.certPath') }}</dt>
                <dd class="sui-kv-value">
                  <v-tooltip location="top" :text="item.server.certificate_path">
                    <template #activator="{ props: tipProps }">
                      <span v-bind="tipProps" class="sui-mono sui-path" dir="ltr">
                        {{ truncatePath(item.server.certificate_path) }}
                      </span>
                    </template>
                  </v-tooltip>
                </dd>
              </div>

              <div
                v-else-if="!isReality(item) && item.server?.certificate?.length"
                class="sui-kv-row"
              >
                <dt class="sui-kv-label">{{ $t('tls.cert') }}</dt>
                <dd class="sui-kv-value">
                  <v-chip size="small" variant="tonal" color="secondary">
                    {{ $t('tls.useText') }}
                  </v-chip>
                </dd>
              </div>

              <div v-if="acmeDomains(item)" class="sui-kv-row">
                <dt class="sui-kv-label">{{ $t('cert.domain') }}</dt>
                <dd
                  class="sui-kv-value sui-mono text-truncate"
                  dir="ltr"
                  :title="acmeDomains(item)"
                >
                  {{ acmeDomains(item) }}
                </dd>
              </div>

              <div v-if="item.server?.alpn?.length" class="sui-kv-row">
                <dt class="sui-kv-label">ALPN</dt>
                <dd class="sui-kv-value sui-mono" dir="ltr">
                  {{ item.server.alpn.join(', ') }}
                </dd>
              </div>

              <div class="sui-kv-row">
                <dt class="sui-kv-label">ACME / ECH</dt>
                <dd class="sui-kv-value">
                  <div class="sui-flag-group">
                    <v-chip
                      size="small"
                      :variant="item.server?.acme !== undefined ? 'outlined' : 'tonal'"
                      :color="item.server?.acme !== undefined ? 'success' : 'secondary'"
                    >
                      ACME: {{ $t(item.server?.acme === undefined ? 'no' : 'yes') }}
                    </v-chip>
                    <v-chip
                      size="small"
                      :variant="item.server?.ech !== undefined ? 'outlined' : 'tonal'"
                      :color="item.server?.ech !== undefined ? 'info' : 'secondary'"
                    >
                      ECH: {{ $t(item.server?.ech === undefined ? 'no' : 'yes') }}
                    </v-chip>
                  </div>
                </dd>
              </div>
            </dl>
          </v-card-text>

          <v-divider />

          <v-card-actions class="sui-card-actions">
            <v-btn
              type="button"
              icon
              variant="text"
              size="small"
              density="comfortable"
              :aria-label="$t('actions.edit')"
              @click="showModal(item.id)"
            >
              <v-icon icon="mdi-pencil-outline" size="18" aria-hidden="true" />
              <v-tooltip activator="parent" location="top" :text="$t('actions.edit')" />
            </v-btn>

            <v-btn
              type="button"
              icon
              variant="text"
              size="small"
              density="comfortable"
              :loading="cloningId === item.id"
              :disabled="cloningId !== null && cloningId !== item.id"
              :aria-label="$t('actions.clone')"
              @click="clone(item)"
            >
              <v-icon icon="mdi-content-duplicate" size="18" aria-hidden="true" />
              <v-tooltip activator="parent" location="top" :text="$t('actions.clone')" />
            </v-btn>

            <v-spacer />

            <v-btn
              v-if="tlsInbounds(item.id).length === 0"
              type="button"
              icon
              variant="text"
              size="small"
              density="comfortable"
              color="error"
              :aria-label="$t('actions.del')"
              @click="openDeleteDialog(item)"
            >
              <v-icon icon="mdi-delete-outline" size="18" aria-hidden="true" />
              <v-tooltip activator="parent" location="top" :text="$t('actions.del')" />
            </v-btn>
          </v-card-actions>
        </v-card>
      </v-col>
    </v-row>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import TlsVue from '@/layouts/modals/Tls.vue'
import { useDataStore } from '@/store/modules/data'
import type { Inbound } from '@/types/inbounds'
import type { tls } from '@/types/tls'

interface FeatureBadge {
  key: string
  label: string
  color: string
  variant: 'tonal' | 'outlined'
  mono?: boolean
}

const { t } = useI18n()
const dataStore = useDataStore()

const tlsConfigs = computed<tls[]>(() => dataStore.tlsConfigs ?? [])

const inbounds = computed<Inbound[]>(() => dataStore.inbounds ?? [])

const tlsInbounds = (id: number): string[] =>
  inbounds.value.filter((i) => i.tls_id === id).map((i) => i.tag)

const searchQuery = ref('')

const filteredTlsConfigs = computed<tls[]>(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) {
    return tlsConfigs.value
  }
  return tlsConfigs.value.filter((item) => {
    const domains = Array.isArray(item.server?.acme?.domain)
      ? item.server.acme.domain.join(' ')
      : ''
    return (
      String(item.name ?? '')
        .toLowerCase()
        .includes(q) ||
      String(item.server?.server_name ?? '')
        .toLowerCase()
        .includes(q) ||
      String(item.server?.certificate_path ?? '')
        .toLowerCase()
        .includes(q) ||
      String(item.server?.reality?.handshake?.server ?? '')
        .toLowerCase()
        .includes(q) ||
      domains.toLowerCase().includes(q)
    )
  })
})

const modal = ref({
  visible: false,
  id: 0,
  data: '',
})

const showModal = (id: number): void => {
  modal.value.id = id
  const found = id === 0 ? undefined : tlsConfigs.value.find((entry) => entry.id === id)
  modal.value.data = found ? JSON.stringify(found) : '{}'
  modal.value.visible = true
}

const closeModal = (): void => {
  modal.value.visible = false
}

const saveModal = async (data: tls): Promise<void> => {
  const success = await dataStore.save('tls', data.id > 0 ? 'edit' : 'new', data)
  if (success) {
    modal.value.visible = false
  }
}

const cloningId = ref<number | null>(null)

const clone = async (obj: tls): Promise<void> => {
  if (cloningId.value !== null) {
    return
  }
  cloningId.value = obj.id
  try {
    const data = JSON.parse(JSON.stringify(obj)) as tls
    data.id = 0
    data.name = String(data.name ?? 'tls')
    while (tlsConfigs.value.findIndex((item) => item.name === data.name) !== -1) {
      data.name += '-copy'
    }
    await dataStore.save('tls', 'new', data)
  } finally {
    cloningId.value = null
  }
}

const deleteDialog = ref({
  visible: false,
  id: 0,
  name: '',
  loading: false,
})

const openDeleteDialog = (item: tls): void => {
  deleteDialog.value = {
    visible: true,
    id: item.id,
    name: item.name ?? '',
    loading: false,
  }
}

const confirmDeleteTls = async (): Promise<void> => {
  if (deleteDialog.value.loading || !deleteDialog.value.id) {
    return
  }
  deleteDialog.value.loading = true
  try {
    const success = await dataStore.save('tls', 'del', deleteDialog.value.id)
    if (success) {
      deleteDialog.value.visible = false
    }
  } finally {
    deleteDialog.value.loading = false
  }
}

const isReality = (item: tls): boolean => item.server?.reality !== undefined

const primaryServerName = (item: tls): string => {
  if (item.server?.server_name && item.server.server_name.length > 0) {
    return item.server.server_name
  }
  if (item.server?.acme?.default_server_name) {
    return item.server.acme.default_server_name
  }
  if (Array.isArray(item.server?.acme?.domain) && item.server.acme.domain.length > 0) {
    return item.server.acme.domain[0]
  }
  return ''
}

const acmeDomains = (item: tls): string => {
  const domains = item.server?.acme?.domain
  if (!Array.isArray(domains) || domains.length === 0) {
    return ''
  }
  return domains.join(', ')
}

const realityHandshake = (item: tls): string => {
  const hs = item.server?.reality?.handshake
  if (!hs?.server) {
    return ''
  }
  return hs.server_port ? `${hs.server}:${hs.server_port}` : String(hs.server)
}

const featureBadges = (item: tls): FeatureBadge[] => {
  const badges: FeatureBadge[] = []
  if (item.client?.utls?.fingerprint) {
    badges.push({
      key: 'utls',
      label: `uTLS: ${item.client.utls.fingerprint}`,
      color: 'secondary',
      variant: 'tonal',
      mono: true,
    })
  }
  if (item.server?.min_version || item.server?.max_version) {
    const min = item.server?.min_version ?? '1.2'
    const max = item.server?.max_version ?? '1.3'
    badges.push({
      key: 'ver',
      label: min === max ? `TLS ${min}` : `TLS ${min}–${max}`,
      color: 'secondary',
      variant: 'tonal',
      mono: true,
    })
  }
  if (item.server?.kernel_tx || item.server?.kernel_rx) {
    badges.push({
      key: 'ktls',
      label: t('tls.ktls'),
      color: 'info',
      variant: 'tonal',
    })
  }
  return badges
}

const truncateMono = (val: string, maxLen = 16): string => {
  if (!val) {
    return ''
  }
  return val.length > maxLen ? `${val.slice(0, maxLen)}…` : val
}

const truncatePath = (path: string): string => {
  if (!path) {
    return ''
  }
  if (path.length <= 28) {
    return path
  }
  const parts = path.split(/[/\\]/)
  const tail = parts.slice(-2).join('/')
  return `…/${tail}`
}
</script>

<style scoped>
.sui-access-page {
  inline-size: 100%;
}

.sui-tls-card__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  padding-block: 14px 10px;
  padding-inline: 16px;
}

.sui-tls-card__title-group {
  display: flex;
  align-items: center;
  gap: 10px;
  min-inline-size: 0;
  flex: 1 1 auto;
}

.sui-tls-card__avatar {
  flex-shrink: 0;
}

.sui-tls-card__heading {
  min-inline-size: 0;
  flex: 1 1 auto;
}

.sui-tls-card__name {
  font-size: 0.9375rem;
  line-height: 1.35;
}

.sui-tls-card__sni {
  margin-block-start: 2px;
}

.sui-tls-card__badges {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding-block: 0 8px;
  padding-inline: 16px;
}

.sui-tls-card__body {
  padding-block: 6px 14px;
  padding-inline: 16px;
}

.sui-fingerprint,
.sui-path {
  font-size: 0.8125rem;
  display: inline-block;
  max-inline-size: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sui-flag-group {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 4px;
}

.sui-card-actions {
  padding-block: 6px;
  padding-inline: 10px;
  gap: 2px;
}

.sui-confirm-target {
  display: inline-flex;
  align-items: center;
  padding-block: 6px;
  padding-inline: 10px;
  border-radius: var(--sui-radius-sm);
  border: 1px solid var(--sui-hairline);
  background: rgb(var(--v-theme-surface-light));
}
</style>
