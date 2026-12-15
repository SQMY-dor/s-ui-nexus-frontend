<template>
  <v-dialog transition="dialog-bottom-transition" width="100%" max-width="840">
    <v-card class="sui-modal-card" :loading="loading">
      <div class="sui-modal-header">
        <div class="d-flex align-center ga-3 min-w-0">
          <v-avatar color="primary" variant="tonal" size="34" rounded="md" class="flex-shrink-0">
            <v-icon icon="mdi-account-outline" size="18" />
          </v-avatar>
          <div class="d-flex align-center ga-2 min-w-0">
            <div class="text-subtitle-1 font-weight-semibold text-truncate">
              {{ $t('actions.' + title) + ' ' + $t('objects.client') }}
            </div>
            <v-chip
              v-if="id > 0 && client.name"
              size="small"
              variant="tonal"
              color="secondary"
              class="sui-mono"
            >
              {{ client.name }}
            </v-chip>
          </div>
        </div>
        <div class="d-flex align-center ga-2 flex-shrink-0">
          <JsonObjectEditor v-model="client" />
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

      <template v-if="!loading">
        <v-tabs v-model="tab" align-tabs="start" class="px-4 sui-modal-tabs">
          <v-tab value="t1">{{ $t('client.basics') }}</v-tab>
          <v-tab value="t2">{{ $t('client.config') }}</v-tab>
          <v-tab value="t3">{{ $t('client.links') }}</v-tab>
        </v-tabs>
        <v-divider />
      </template>

      <div class="sui-modal-body">
        <v-skeleton-loader
          v-if="loading"
          type="article, divider, list-item-two-line, list-item-two-line"
        />

        <v-window v-show="!loading" v-model="tab">
          <v-window-item value="t1">
            <div class="sui-section-header">
              <span>{{ $t('client.basics') }}</span>
            </div>
            <v-row>
              <v-col cols="12" sm="6" md="4">
                <v-text-field v-model="client.name" :label="$t('client.name')" hide-details />
              </v-col>
              <v-col cols="12" sm="6" md="4">
                <v-combobox
                  v-model="client.group"
                  :items="groups"
                  :label="$t('client.group')"
                  hide-details
                />
              </v-col>
              <v-col cols="12" sm="6" md="4" class="d-flex align-center">
                <v-switch
                  v-model="client.enable"
                  color="primary"
                  :label="$t('enable')"
                  hide-details
                />
              </v-col>
              <v-col cols="12">
                <v-text-field v-model="client.desc" :label="$t('client.desc')" hide-details />
              </v-col>
            </v-row>

            <div class="sui-section-header mt-5">
              <span>{{ $t('stats.volume') }} &amp; {{ $t('date.expiry') }}</span>
            </div>
            <v-row>
              <v-col cols="12" sm="6" md="4">
                <v-text-field
                  v-model.number="Volume"
                  type="number"
                  min="0"
                  :label="$t('stats.volume')"
                  suffix="GiB"
                  hide-details
                />
              </v-col>
              <v-col v-if="!(client.delayStart && !client.autoReset)" cols="12" sm="6" md="4">
                <DatePick :expiry="expDate" @submit="setDate" />
              </v-col>
              <v-col v-if="client.autoReset || client.delayStart" cols="12" sm="6" md="4">
                <v-text-field
                  v-model.number="resetDays"
                  type="number"
                  min="1"
                  :label="$t('client.resetDays')"
                  hide-details
                />
              </v-col>
            </v-row>
            <v-row class="mt-1">
              <v-col cols="12" sm="6" md="4">
                <v-switch
                  v-model="delayStart"
                  color="primary"
                  :disabled="client.up + client.down > 0"
                  :label="$t('client.delayStart')"
                  hide-details
                />
              </v-col>
              <v-col cols="12" sm="6" md="4">
                <v-switch
                  v-model="autoReset"
                  color="primary"
                  :label="$t('client.autoReset')"
                  hide-details
                />
              </v-col>
            </v-row>

            <template v-if="id > 0">
              <div class="sui-section-header mt-5">
                <span>{{ $t('stats.usage') }}</span>
                <v-btn
                  type="button"
                  size="small"
                  variant="tonal"
                  color="warning"
                  prepend-icon="mdi-restore"
                  @click="resetUsage"
                >
                  {{ $t('reset') }}
                </v-btn>
              </div>
              <div class="sui-usage-panel">
                <v-row align="center">
                  <v-col cols="12" sm="6">
                    <div class="d-flex justify-space-between align-baseline mb-1">
                      <span class="text-caption text-medium-emphasis">{{ $t('stats.usage') }}</span>
                      <span class="sui-num font-weight-semibold text-body-2" dir="ltr">
                        {{ total
                        }}<span v-if="percent > 0" class="text-caption text-medium-emphasis ms-1"
                          >({{ percent }}%)</span
                        >
                      </span>
                    </div>
                    <v-progress-linear
                      v-if="client.volume > 0"
                      :model-value="percent"
                      :color="percentColor"
                      height="6"
                      rounded
                    />
                  </v-col>
                  <v-col
                    cols="12"
                    sm="6"
                    class="d-flex align-center justify-sm-end ga-4 sui-num text-body-2"
                    dir="ltr"
                  >
                    <span class="d-inline-flex align-center ga-1 text-upload font-weight-medium">
                      <v-icon icon="mdi-arrow-up" size="15" />
                      {{ up }}
                    </span>
                    <span class="d-inline-flex align-center ga-1 text-download font-weight-medium">
                      <v-icon icon="mdi-arrow-down" size="15" />
                      {{ down }}
                    </span>
                  </v-col>
                </v-row>
                <v-row v-if="client.autoReset" class="mt-2 pt-2 sui-usage-divider">
                  <v-col cols="12" sm="6">
                    <div class="text-caption text-medium-emphasis">
                      {{ $t('client.nextReset') }}
                    </div>
                    <div class="sui-mono text-body-2" dir="ltr">{{ nextResetFormatted }}</div>
                  </v-col>
                  <v-col cols="12" sm="6" class="text-sm-end">
                    <div class="text-caption text-medium-emphasis">
                      {{ $t('main.stats.totalUsage') }}
                    </div>
                    <div class="d-inline-flex align-center ga-3 sui-num text-body-2" dir="ltr">
                      <span class="text-upload font-weight-medium">↑ {{ totalUp }}</span>
                      <span class="text-download font-weight-medium">↓ {{ totalDown }}</span>
                    </div>
                  </v-col>
                </v-row>
              </div>
            </template>

            <div class="sui-section-header mt-5">
              <span>{{ $t('client.inboundTags') }}</span>
              <v-btn
                type="button"
                size="small"
                variant="tonal"
                color="primary"
                prepend-icon="mdi-set-all"
                @click="setAllInbounds"
              >
                {{ $t('all') }}
              </v-btn>
            </div>
            <v-row>
              <v-col cols="12">
                <v-select
                  v-model="clientInbounds"
                  :items="inboundTags"
                  :label="$t('client.inboundTags')"
                  clearable
                  multiple
                  chips
                  hide-details
                />
              </v-col>
            </v-row>
          </v-window-item>

          <v-window-item value="t2">
            <div class="sui-section-header">
              <span>{{ $t('client.config') }}</span>
              <v-btn
                type="button"
                size="small"
                variant="tonal"
                color="primary"
                prepend-icon="mdi-refresh"
                @click="shuffle()"
              >
                {{ $t('reset') + ' - ' + $t('all') }}
              </v-btn>
            </div>

            <div class="d-flex flex-column ga-3">
              <div v-for="key in Object.keys(clientConfig)" :key="key" class="sui-proto-row">
                <div class="d-flex align-center justify-space-between mb-2">
                  <span class="sui-mono text-caption font-weight-semibold text-uppercase">{{
                    key
                  }}</span>
                  <v-btn
                    type="button"
                    icon
                    variant="text"
                    size="small"
                    :aria-label="$t('reset')"
                    @click="shuffle(key)"
                  >
                    <v-icon icon="mdi-refresh" size="18" />
                    <v-tooltip activator="parent" location="top">{{ $t('reset') }}</v-tooltip>
                  </v-btn>
                </div>
                <v-row>
                  <v-col v-if="clientConfig[key].password !== undefined" cols="12" sm="6">
                    <v-text-field
                      v-model="clientConfig[key].password"
                      class="sui-mono"
                      label="Password"
                      :type="revealedSecrets[key + '-pw'] ? 'text' : 'password'"
                      hide-details
                    >
                      <template #append-inner>
                        <v-btn
                          type="button"
                          :icon="
                            revealedSecrets[key + '-pw'] ? 'mdi-eye-off-outline' : 'mdi-eye-outline'
                          "
                          variant="text"
                          width="28"
                          height="28"
                          :aria-label="
                            revealedSecrets[key + '-pw']
                              ? $t('ui.hidePassword')
                              : $t('ui.showPassword')
                          "
                          @click="toggleSecret(key + '-pw')"
                        />
                      </template>
                    </v-text-field>
                  </v-col>
                  <v-col v-if="clientConfig[key].uuid !== undefined" cols="12" sm="6">
                    <v-text-field
                      v-model="clientConfig[key].uuid"
                      class="sui-mono"
                      label="UUID"
                      hide-details
                    />
                  </v-col>
                  <v-col v-if="key === 'vless'" cols="12" sm="6">
                    <v-text-field
                      v-model="clientConfig[key].flow"
                      class="sui-mono"
                      label="Flow"
                      hide-details
                    />
                  </v-col>
                  <v-col v-if="key === 'hysteria'" cols="12" sm="6">
                    <v-text-field
                      v-model="clientConfig[key].auth_str"
                      class="sui-mono"
                      label="Auth"
                      :type="revealedSecrets[key + '-auth'] ? 'text' : 'password'"
                      hide-details
                    >
                      <template #append-inner>
                        <v-btn
                          type="button"
                          :icon="
                            revealedSecrets[key + '-auth']
                              ? 'mdi-eye-off-outline'
                              : 'mdi-eye-outline'
                          "
                          variant="text"
                          width="28"
                          height="28"
                          :aria-label="
                            revealedSecrets[key + '-auth']
                              ? $t('ui.hidePassword')
                              : $t('ui.showPassword')
                          "
                          @click="toggleSecret(key + '-auth')"
                        />
                      </template>
                    </v-text-field>
                  </v-col>
                </v-row>
              </div>
            </div>
          </v-window-item>

          <v-window-item value="t3">
            <template v-if="links.length > 0">
              <div class="sui-section-header">
                <span>{{ $t('client.links') }}</span>
                <v-chip size="x-small" variant="tonal" class="sui-num">{{ links.length }}</v-chip>
              </div>
              <div class="d-flex flex-column ga-2 mb-4">
                <div
                  v-for="(lnk, index) in links"
                  :key="`${lnk.type}-${index}-${lnk.uri}`"
                  class="sui-link-row"
                >
                  <v-chip
                    size="x-small"
                    variant="tonal"
                    color="secondary"
                    class="sui-num flex-shrink-0"
                  >
                    {{ index + 1 }}
                  </v-chip>
                  <div class="sui-mono text-caption sui-link-uri" dir="ltr">{{ lnk.uri }}</div>
                  <v-btn
                    type="button"
                    icon="mdi-content-copy"
                    variant="text"
                    size="small"
                    class="flex-shrink-0"
                    :aria-label="$t('copyToClipboard')"
                    @click="copyToClipboard(lnk.uri)"
                  />
                </div>
              </div>
            </template>

            <template v-if="nodeLinks.length > 0">
              <div class="sui-section-header">
                <span>{{ $t('node.clientLinksHint') }}</span>
                <v-chip size="x-small" variant="tonal" color="info" class="sui-num">{{
                  nodeLinks.length
                }}</v-chip>
              </div>
              <div class="d-flex flex-column ga-2 mb-4">
                <div
                  v-for="(lnk, index) in nodeLinks"
                  :key="`node-${index}-${lnk.uri}`"
                  class="sui-link-row"
                >
                  <v-chip
                    size="x-small"
                    color="info"
                    variant="tonal"
                    dir="ltr"
                    class="flex-shrink-0"
                  >
                    {{ lnk.remark }}
                  </v-chip>
                  <div class="sui-mono text-caption sui-link-uri" dir="ltr">{{ lnk.uri }}</div>
                  <v-btn
                    type="button"
                    icon="mdi-content-copy"
                    variant="text"
                    size="small"
                    class="flex-shrink-0"
                    :aria-label="$t('copyToClipboard')"
                    @click="copyToClipboard(lnk.uri)"
                  />
                </div>
              </div>
            </template>

            <div class="sui-section-header">
              <span>{{ $t('client.external') }}</span>
              <v-btn
                type="button"
                size="small"
                variant="tonal"
                color="primary"
                prepend-icon="mdi-plus"
                @click="extLinks.push({ type: 'external', uri: '' })"
              >
                {{ $t('actions.add') }}
              </v-btn>
            </div>
            <v-row v-for="(lnk, index) in extLinks" :key="`ext-${index}`" class="mb-1">
              <v-col cols="12">
                <v-text-field
                  v-model="lnk.uri"
                  dir="ltr"
                  class="sui-mono"
                  :label="$t('client.external') + ' ' + (index + 1)"
                  :placeholder="extLinkPlaceholder"
                  hide-details
                >
                  <template #append>
                    <v-btn
                      type="button"
                      icon="mdi-delete-outline"
                      variant="text"
                      size="small"
                      color="error"
                      :aria-label="$t('actions.del')"
                      @click="extLinks.splice(index, 1)"
                    />
                  </template>
                </v-text-field>
              </v-col>
            </v-row>

            <div class="sui-section-header mt-4">
              <span>{{ $t('client.sub') }}</span>
              <v-btn
                type="button"
                size="small"
                variant="tonal"
                color="primary"
                prepend-icon="mdi-plus"
                @click="subLinks.push({ type: 'sub', uri: '' })"
              >
                {{ $t('actions.add') }}
              </v-btn>
            </div>
            <v-row v-for="(lnk, index) in subLinks" :key="`sub-${index}`" class="mb-1">
              <v-col cols="12">
                <v-text-field
                  v-model="lnk.uri"
                  dir="ltr"
                  class="sui-mono"
                  :label="$t('client.sub') + ' ' + (index + 1)"
                  :placeholder="subLinkPlaceholder"
                  hide-details
                >
                  <template #append>
                    <v-btn
                      type="button"
                      icon="mdi-delete-outline"
                      variant="text"
                      size="small"
                      color="error"
                      :aria-label="$t('actions.del')"
                      @click="subLinks.splice(index, 1)"
                    />
                  </template>
                </v-text-field>
              </v-col>
            </v-row>
          </v-window-item>
        </v-window>
      </div>

      <v-divider />

      <div class="sui-modal-actions">
        <v-btn type="button" variant="text" @click="closeModal">
          {{ $t('actions.close') }}
        </v-btn>
        <v-btn type="button" color="primary" variant="flat" :loading="loading" @click="saveChanges">
          {{ $t('actions.save') }}
        </v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import DatePick from '@/components/DateTime.vue'
import { toBcp47Locale } from '@/locales'
import { isNodeLinkRemark } from '@/plugins/cluster'
import { copyToClipboard } from '@/plugins/copy'
import { HumanReadable } from '@/plugins/utils'
import { useDataStore } from '@/store/modules/data'
import {
  createClient,
  randomConfigs,
  shuffleConfigs,
  updateConfigs,
  type Client,
  type Config,
  type Link,
} from '@/types/clients'
import { clonePlain, sortNumericIds } from './modalUtils'

interface InboundTagOption {
  title: string
  value: number
}

const props = withDefaults(
  defineProps<{
    visible?: boolean
    id?: number
    inboundTags?: InboundTagOption[]
    groups?: string[]
  }>(),
  {
    visible: false,
    id: 0,
    inboundTags: () => [],
    groups: () => [],
  },
)

const emit = defineEmits<{
  close: []
}>()

const dataStore = useDataStore()
const { locale: i18nLocale } = useI18n()

const client = ref<Client>(createClient())
const title = ref('add')
const loading = ref(false)
const loadSeq = ref(0)
const tab = ref('t1')
const clientConfig = ref<Config>({})
const revealedSecrets = ref<Record<string, boolean>>({})
const links = ref<Link[]>([])
const extLinks = ref<Link[]>([])
const nodeLinks = ref<Link[]>([])
const subLinks = ref<Link[]>([])

const extLinkPlaceholder = '<protocol>://<data>'
const subLinkPlaceholder = 'http[s]://<domain>[:]<port>/<path>'

function toggleSecret(key: string): void {
  revealedSecrets.value[key] = !revealedSecrets.value[key]
}

async function updateData(clientId: number): Promise<void> {
  const seq = ++loadSeq.value
  revealedSecrets.value = {}
  if (clientId > 0) {
    loading.value = true
    try {
      const newData = await dataStore.loadClients(clientId)
      if (seq !== loadSeq.value || !props.visible) {
        return
      }
      client.value = clonePlain(createClient(newData))
      title.value = 'edit'
      clientConfig.value = client.value.config ?? {}
    } finally {
      if (seq === loadSeq.value) {
        loading.value = false
      }
    }
  } else {
    client.value = clonePlain(createClient())
    title.value = 'add'
    clientConfig.value = randomConfigs(client.value.name || 'client')
    client.value.config = clientConfig.value
    loading.value = false
  }
  links.value = client.value.links?.filter((l) => l.type === 'local') ?? []
  // Cluster node links ("[node] tag") are generated by the master's node
  // sync and re-attached server-side on save: show them read-only.
  const nodeNames = (dataStore.nodes ?? []).map((n) => n.name)
  nodeLinks.value =
    client.value.links?.filter(
      (l) => l.type === 'external' && isNodeLinkRemark(l.remark, nodeNames),
    ) ?? []
  extLinks.value =
    client.value.links?.filter(
      (l) => l.type === 'external' && !isNodeLinkRemark(l.remark, nodeNames),
    ) ?? []
  subLinks.value = client.value.links?.filter((l) => l.type === 'sub') ?? []
  tab.value = 't1'
}

function closeModal(): void {
  loadSeq.value++
  revealedSecrets.value = {}
  loading.value = false
  emit('close')
}

async function saveChanges(): Promise<void> {
  if (!props.visible || loading.value) {
    return
  }
  // Check duplicate name
  const isDuplicateName = dataStore.checkClientName(props.id, client.value.name)
  if (isDuplicateName) {
    return
  }

  // Check if delayStart is true and autoReset is false, set expiry to 0
  if (client.value.delayStart && !client.value.autoReset) {
    client.value.expiry = 0
  }

  // Save data
  loading.value = true
  try {
    client.value.config = updateConfigs(clientConfig.value, client.value.name)
    client.value.links = [
      ...extLinks.value.filter((l) => l.uri !== ''),
      ...nodeLinks.value,
      ...subLinks.value.filter((l) => l.uri !== ''),
    ]
    const success = await dataStore.save('clients', props.id === 0 ? 'new' : 'edit', client.value)
    if (success) {
      closeModal()
    }
  } finally {
    loading.value = false
  }
}

function setDate(newDate: number): void {
  client.value.expiry = newDate
}

function setAllInbounds(): void {
  client.value.inbounds = sortNumericIds((props.inboundTags ?? []).map((i) => i.value))
}

function shuffle(k?: string): void {
  shuffleConfigs(clientConfig.value, k)
}

function resetUsage(): void {
  client.value.totalUp = (client.value.totalUp ?? 0) + client.value.up
  client.value.totalDown = (client.value.totalDown ?? 0) + client.value.down
  client.value.up = 0
  client.value.down = 0
}

const clientInbounds = computed<number[]>({
  get: () => sortNumericIds(client.value.inbounds),
  set: (v: number[] | null) => {
    client.value.inbounds = sortNumericIds(v)
  },
})

const expDate = computed<number>({
  get: () => client.value.expiry,
  set: (v: number) => {
    client.value.expiry = v
  },
})

const Volume = computed<number>({
  get: () => (client.value.volume === 0 ? 0 : client.value.volume / 1024 ** 3),
  set: (v: number) => {
    client.value.volume = Number.isFinite(v) && v > 0 ? Math.round(v * 1024 ** 3) : 0
  },
})

const autoReset = computed<boolean>({
  get: () => client.value.autoReset ?? false,
  set: (v: boolean) => {
    client.value.autoReset = v
    if (v) {
      if (!client.value.resetDays || client.value.resetDays < 1) {
        client.value.resetDays = 1
      }
    } else {
      client.value.nextReset = 0
      if (!client.value.delayStart) {
        client.value.resetDays = 0
      }
    }
  },
})

const delayStart = computed<boolean>({
  get: () => client.value.delayStart ?? false,
  set: (v: boolean) => {
    client.value.delayStart = v
    if (v) {
      if (!client.value.resetDays || client.value.resetDays < 1) {
        client.value.resetDays = 1
      }
      if (!autoReset.value) {
        client.value.expiry = 0
      }
    } else if (!client.value.autoReset) {
      client.value.resetDays = 0
    }
  },
})

const resetDays = computed<number>({
  get: () => client.value.resetDays ?? 1,
  set: (v: number | null) => {
    const parsed = Number(v)
    const next = Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 1
    if (client.value.nextReset && client.value.nextReset > 0) {
      client.value.nextReset += (next - (client.value.resetDays ?? 0)) * 24 * 60 * 60
    }
    client.value.resetDays = next
  },
})

const up = computed(() => HumanReadable.sizeFormat(client.value.up))
const down = computed(() => HumanReadable.sizeFormat(client.value.down))
const total = computed(() => HumanReadable.sizeFormat(client.value.down + client.value.up))
const totalUp = computed(() =>
  HumanReadable.sizeFormat((client.value.totalUp ?? 0) + client.value.up),
)
const totalDown = computed(() =>
  HumanReadable.sizeFormat((client.value.totalDown ?? 0) + client.value.down),
)

const nextResetFormatted = computed<string>(() => {
  const ts = client.value.nextReset ?? 0
  if (ts === 0) {
    return '-'
  }
  const date = new Date(ts * 1000)
  return date.toLocaleString(toBcp47Locale(String(i18nLocale.value)))
})

const percent = computed<number>(() =>
  client.value.volume > 0
    ? Math.round(((client.value.up + client.value.down) * 100) / client.value.volume)
    : 0,
)

const percentColor = computed<string>(() =>
  client.value.up + client.value.down >= client.value.volume
    ? 'error'
    : percent.value > 90
      ? 'warning'
      : 'success',
)

watch(
  () => props.visible,
  (newValue) => {
    if (newValue) {
      void updateData(props.id)
    } else {
      loadSeq.value++
      revealedSecrets.value = {}
      loading.value = false
    }
  },
)
</script>

<style scoped>
.sui-usage-panel,
.sui-proto-row {
  padding-block: 12px;
  padding-inline: 14px;
  border-radius: var(--sui-radius-md);
  border: 1px solid var(--sui-hairline);
  background-color: rgb(var(--v-theme-surface-light));
}

.sui-usage-divider {
  border-block-start: 1px solid var(--sui-hairline);
}

.sui-link-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-block: 8px;
  padding-inline: 10px;
  border-radius: var(--sui-radius-sm);
  border: 1px solid var(--sui-hairline);
  background-color: rgb(var(--v-theme-surface-light));
}

.sui-link-uri {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
