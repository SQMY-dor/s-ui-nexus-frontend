<template>
  <div class="sui-services-page">
    <ServiceVue
      :id="modal.id"
      v-model="modal.visible"
      :visible="modal.visible"
      :data="modal.data"
      :in-tags="inTags"
      :ts-tags="tsTags"
      :ss-tags="ssTags"
      :tls-configs="tlsConfigs"
      @close="closeModal"
    />

    <ConfirmDialog
      v-model="delDialog.visible"
      :title="`${$t('actions.del')} ${delDialog.tag}`"
      :message="$t('ui.deleteConfirm')"
      :confirm-text="$t('actions.del')"
      :cancel-text="$t('ui.cancel')"
      confirm-color="error"
      icon="mdi-delete-alert-outline"
      :loading="delDialog.loading"
      @confirm="confirmDelSrv"
    />

    <PageHeader
      v-model:search="search"
      :title="$t('pages.services')"
      :subtitle="$t('organization.serviceHelp')"
      :count="filteredServices.length"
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

    <div class="sui-services-tabs mb-4">
      <v-tabs v-model="category" color="primary" density="compact" show-arrows>
        <v-tab value="all">
          {{ $t('all') }}
          <v-chip size="x-small" variant="outlined" color="secondary" class="ms-2 sui-num">
            {{ services.length }}
          </v-chip>
        </v-tab>
        <v-tab value="network">
          {{ $t('organization.networkServices') }}
          <v-chip size="x-small" variant="outlined" color="secondary" class="ms-2 sui-num">
            {{ networkCount }}
          </v-chip>
        </v-tab>
        <v-tab value="ai">
          {{ $t('organization.aiServices') }}
          <v-chip size="x-small" variant="outlined" color="secondary" class="ms-2 sui-num">
            {{ aiCount }}
          </v-chip>
        </v-tab>
      </v-tabs>
    </div>

    <EmptyState
      v-if="filteredServices.length === 0"
      icon="mdi-cogs"
      :title="$t('ui.noItems')"
      :description="$t('ui.noItemsHint')"
      :action-text="services.length === 0 ? $t('actions.add') : undefined"
      @action="showModal(0)"
    />

    <v-row v-else>
      <v-col v-for="item in filteredServices" :key="item.tag" cols="12" sm="6" md="4" lg="3">
        <v-card class="sui-resource-card sui-service-card d-flex flex-column fill-height">
          <div class="sui-service-card__head">
            <div class="d-flex align-center ga-2 min-width-0">
              <v-avatar
                :color="isAiService(item.type) ? 'primary' : 'info'"
                variant="tonal"
                size="32"
                rounded="md"
                class="flex-shrink-0"
              >
                <v-icon
                  :icon="isAiService(item.type) ? 'mdi-robot-outline' : 'mdi-lan'"
                  size="18"
                  aria-hidden="true"
                />
              </v-avatar>
              <span class="sui-mono text-subtitle-1 font-weight-semibold text-truncate" dir="ltr">
                {{ item.tag }}
              </span>
            </div>
            <v-chip
              size="small"
              variant="outlined"
              :color="isAiService(item.type) ? 'primary' : 'info'"
              class="sui-mono flex-shrink-0"
            >
              {{ item.type }}
            </v-chip>
          </div>

          <v-divider />

          <v-card-text class="py-3 flex-grow-1">
            <dl class="sui-kv-list">
              <div class="sui-kv-row">
                <dt class="sui-kv-label">{{ $t('in.addr') }}</dt>
                <dd class="sui-kv-value sui-mono" dir="ltr">{{ item.listen || '-' }}</dd>
              </div>
              <div class="sui-kv-row">
                <dt class="sui-kv-label">{{ $t('in.port') }}</dt>
                <dd class="sui-kv-value sui-mono sui-num" dir="ltr">
                  {{ item.listen_port ?? '-' }}
                </dd>
              </div>
              <div class="sui-kv-row">
                <dt class="sui-kv-label">{{ $t('objects.tls') }}</dt>
                <dd class="sui-kv-value">
                  <v-chip
                    size="x-small"
                    variant="outlined"
                    :color="item.tls_id > 0 ? 'success' : 'secondary'"
                  >
                    {{ item.tls_id > 0 ? $t('security.enabled') : $t('security.disabled') }}
                  </v-chip>
                </dd>
              </div>
            </dl>
          </v-card-text>

          <v-divider />

          <v-card-actions class="px-3 py-2">
            <v-btn
              type="button"
              variant="outlined"
              color="primary"
              size="small"
              prepend-icon="mdi-pencil-outline"
              @click="showModal(item.id)"
            >
              {{ $t('actions.edit') }}
            </v-btn>
            <v-spacer />
            <v-btn
              type="button"
              icon
              variant="text"
              size="small"
              color="error"
              :aria-label="$t('actions.del')"
              @click="askDelSrv(item)"
            >
              <v-icon icon="mdi-delete-outline" aria-hidden="true" />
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
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import ServiceVue from '@/layouts/modals/Service.vue'
import { useDataStore } from '@/store/modules/data'
import type { Srv } from '@/types/services'
import type { tls } from '@/types/tls'

const dataStore = useDataStore()

const category = ref('all')
const search = ref('')

const services = computed<Srv[]>(() => dataStore.services ?? [])

const isAiService = (type: string): boolean => ['ocm', 'ccm'].includes(type)

const networkCount = computed<number>(
  () => services.value.filter((item) => !isAiService(item.type)).length,
)
const aiCount = computed<number>(
  () => services.value.filter((item) => isAiService(item.type)).length,
)

const filteredServices = computed<Srv[]>(() => {
  const q = search.value.trim().toLowerCase()
  return services.value.filter((item) => {
    const matchesCategory =
      category.value === 'all' || (isAiService(item.type) ? 'ai' : 'network') === category.value
    if (!matchesCategory) {
      return false
    }
    if (!q) {
      return true
    }
    return (
      String(item.tag ?? '')
        .toLowerCase()
        .includes(q) ||
      String(item.type ?? '')
        .toLowerCase()
        .includes(q) ||
      String(item.listen ?? '')
        .toLowerCase()
        .includes(q) ||
      String(item.listen_port ?? '').includes(q)
    )
  })
})

const tsTags = computed<string[]>(() =>
  (dataStore.endpoints ?? [])
    .filter((o) => o.type === 'tailscale')
    .map((o) => o.tag)
    .filter((t): t is string => Boolean(t)),
)

const ssTags = computed<string[]>(() =>
  (dataStore.inbounds ?? []).filter((o) => o.type === 'shadowsocks' && !o.users).map((o) => o.tag),
)

const inTags = computed<string[]>(() => [
  ...(dataStore.inbounds ?? [])
    .map((o) => o.tag)
    .filter((t): t is string => t !== null && t !== undefined),
  ...(dataStore.endpoints ?? [])
    .filter((e) => (e.listen_port ?? 0) > 0)
    .map((e) => e.tag)
    .filter((t): t is string => Boolean(t)),
])

const tlsConfigs = computed<tls[]>(() => dataStore.tlsConfigs ?? [])

const modal = ref({
  visible: false,
  id: 0,
  data: '',
})

const delDialog = ref({
  visible: false,
  id: 0,
  tag: '',
  loading: false,
})

const showModal = (id: number): void => {
  modal.value.id = id
  const found = id === 0 ? undefined : services.value.findLast((o) => o.id === id)
  modal.value.data = found ? JSON.stringify(found) : ''
  modal.value.visible = true
}

const closeModal = (): void => {
  modal.value.visible = false
}

const askDelSrv = (item: Srv): void => {
  delDialog.value = {
    visible: true,
    id: item.id,
    tag: item.tag ?? '',
    loading: false,
  }
}

const confirmDelSrv = async (): Promise<void> => {
  if (delDialog.value.loading) {
    return
  }
  const index = services.value.findIndex((i) => i.id === delDialog.value.id)
  const tag = index >= 0 ? services.value[index].tag : delDialog.value.tag
  if (!tag) {
    delDialog.value.visible = false
    return
  }
  delDialog.value.loading = true
  try {
    const success = await dataStore.save('services', 'del', tag)
    if (success) {
      delDialog.value.visible = false
    }
  } finally {
    delDialog.value.loading = false
  }
}
</script>

<style scoped>
.min-width-0 {
  min-inline-size: 0;
}

.sui-services-tabs {
  border-block-end: 1px solid var(--sui-hairline);
}

.sui-service-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-block: 14px;
  padding-inline: 16px;
}
</style>
