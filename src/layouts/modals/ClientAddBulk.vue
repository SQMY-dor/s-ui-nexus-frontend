<template>
  <v-dialog
    transition="dialog-bottom-transition"
    width="100%"
    max-width="780"
    :persistent="loading"
  >
    <v-card class="sui-modal-card" :loading="loading">
      <div class="sui-modal-header">
        <div class="d-flex align-center ga-3 min-w-0">
          <v-avatar color="primary" variant="tonal" size="34" rounded="md" class="flex-shrink-0">
            <v-icon icon="mdi-account-multiple-plus-outline" size="18" />
          </v-avatar>
          <div class="text-subtitle-1 font-weight-semibold text-truncate">
            {{ $t('actions.addbulk') }}
          </div>
        </div>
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

      <v-divider />

      <div class="sui-modal-body">
        <div class="sui-section-header">
          <span>{{ $t('client.basics') }}</span>
        </div>
        <v-row>
          <v-col cols="12" sm="4">
            <v-text-field
              v-model.number="count"
              type="number"
              min="1"
              max="100"
              :label="$t('count')"
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="8">
            <v-combobox
              v-model="bulkData.group"
              :items="groups"
              :label="$t('client.group')"
              hide-details
            />
          </v-col>
          <v-col cols="12">
            <v-combobox
              v-model="bulkData.name"
              chips
              multiple
              :items="patterns"
              :label="$t('client.name')"
              hide-details
            />
          </v-col>
          <v-col cols="12">
            <v-combobox
              v-model="bulkData.desc"
              chips
              multiple
              :items="patterns"
              :label="$t('client.desc')"
              hide-details
            />
          </v-col>
        </v-row>

        <div class="sui-section-header mt-5">
          <span>{{ $t('stats.volume') }} &amp; {{ $t('date.expiry') }}</span>
        </div>
        <v-row>
          <v-col cols="12" sm="6" md="4">
            <v-text-field
              v-model.number="bulkData.Volume"
              type="number"
              min="0"
              :label="$t('stats.volume')"
              suffix="GiB"
              hide-details
            />
          </v-col>
          <v-col v-if="!(bulkData.delayStart && !bulkData.autoReset)" cols="12" sm="6" md="4">
            <DatePick :expiry="bulkData.expiry" @submit="setDate" />
          </v-col>
          <v-col v-if="bulkData.autoReset || bulkData.delayStart" cols="12" sm="6" md="4">
            <v-text-field
              v-model.number="bulkData.resetDays"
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
              v-model="bulkData.delayStart"
              color="primary"
              :label="$t('client.delayStart')"
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <v-switch
              v-model="bulkData.autoReset"
              color="primary"
              :label="$t('client.autoReset')"
              hide-details
            />
          </v-col>
        </v-row>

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
              v-model="bulkData.clientInbounds"
              :items="inboundTags"
              :label="$t('client.inboundTags')"
              multiple
              chips
              hide-details
            />
          </v-col>
        </v-row>
      </div>

      <v-divider />

      <div class="sui-modal-actions">
        <v-btn type="button" variant="text" :disabled="loading" @click="closeModal">
          {{ $t('actions.close') }}
        </v-btn>
        <v-btn
          type="button"
          color="primary"
          variant="flat"
          :loading="loading"
          :disabled="loading || !isCountValid"
          @click="saveChanges"
        >
          {{ $t('actions.save') }}
        </v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { push } from 'notivue'
import { computed, ref, watch } from 'vue'
import DatePick from '@/components/DateTime.vue'
import { i18n } from '@/locales'
import { RandomUtil } from '@/plugins/randomUtil'
import { useDataStore } from '@/store/modules/data'
import { createClient, randomConfigs, type Client } from '@/types/clients'
import { sortNumericIds } from './modalUtils'

interface InboundTagOption {
  title: string
  value: number
}

interface PatternOption {
  title: string
  value: 'random' | 'order'
}

type PatternToken = string | PatternOption

interface BulkAddForm {
  name: PatternToken[]
  desc: PatternToken[]
  group: string
  clientInbounds: number[]
  expiry: number
  Volume: number
  delayStart: boolean
  autoReset: boolean
  resetDays: number
}

const props = withDefaults(
  defineProps<{
    visible?: boolean
    inboundTags?: InboundTagOption[]
    groups?: string[]
  }>(),
  {
    visible: false,
    inboundTags: () => [],
    groups: () => [],
  },
)

const emit = defineEmits<{
  close: []
}>()

const dataStore = useDataStore()

const count = ref(1)
const clients = ref<Client[]>([])
const loading = ref(false)
const bulkData = ref<BulkAddForm>({
  name: [],
  desc: [],
  group: '',
  clientInbounds: [],
  expiry: 0,
  Volume: 0,
  delayStart: false,
  autoReset: false,
  resetDays: 0,
})

const patterns = computed<PatternOption[]>(() => [
  { title: i18n.global.t('bulk.random'), value: 'random' },
  { title: i18n.global.t('bulk.order'), value: 'order' },
])

const normalizedCount = computed<number>(() => {
  const parsed = Number(count.value)
  return Number.isInteger(parsed) ? parsed : Math.floor(parsed)
})

const isCountValid = computed<boolean>(
  () =>
    Number.isInteger(normalizedCount.value) &&
    normalizedCount.value >= 1 &&
    normalizedCount.value <= 100,
)

function resetData(): void {
  count.value = 1
  clients.value = []
  bulkData.value = {
    name: [patterns.value[1], '-', patterns.value[0]],
    desc: [],
    group: '',
    clientInbounds: [],
    expiry: 0,
    Volume: 0,
    delayStart: false,
    autoReset: false,
    resetDays: 0,
  }
}

function closeModal(): void {
  if (loading.value) {
    return
  }
  emit('close')
}

function genByPattern(pattern: PatternToken[], order: number): string {
  if (!Array.isArray(pattern) || pattern.length === 0) {
    return RandomUtil.randomSeq(8)
  }
  let result = ''
  pattern.forEach((p) => {
    if (p !== null && p !== undefined && typeof p === 'object') {
      switch (p.value) {
        case 'random':
          result += RandomUtil.randomSeq(8)
          break
        case 'order':
          result += String(order + 1)
          break
        default:
          break
      }
    } else if (p !== null && p !== undefined) {
      result += String(p)
    }
  })
  return result
}

async function saveChanges(): Promise<void> {
  if (!props.visible || loading.value || !isCountValid.value) {
    return
  }
  const targetCount = normalizedCount.value
  const hasDynamicNameToken = bulkData.value.name.some(
    (n) => n !== null && n !== undefined && typeof n === 'object',
  )
  if (targetCount > 1 && bulkData.value.name.length > 0 && !hasDynamicNameToken) {
    push.error(i18n.global.t('error.dplData'))
    return
  }
  clients.value = []
  loading.value = true
  try {
    const sortedInbounds = sortNumericIds(bulkData.value.clientInbounds)
    const rawVolume = Number(bulkData.value.Volume)
    const volume =
      Number.isFinite(rawVolume) && rawVolume > 0 ? Math.round(rawVolume * 1024 ** 3) : 0
    const needsResetDays = bulkData.value.delayStart || bulkData.value.autoReset
    const rawResetDays = Number(bulkData.value.resetDays)
    const resetDays = needsResetDays
      ? Math.max(1, Number.isFinite(rawResetDays) ? Math.floor(rawResetDays) : 1)
      : 0
    for (let i = 0; i < targetCount; i++) {
      const name = genByPattern(bulkData.value.name, i)
      clients.value.push(
        createClient({
          enable: true,
          name,
          config: randomConfigs(name),
          inbounds: [...sortedInbounds],
          links: [],
          volume,
          expiry:
            bulkData.value.delayStart && !bulkData.value.autoReset ? 0 : bulkData.value.expiry,
          up: 0,
          down: 0,
          desc: bulkData.value.desc.length > 0 ? genByPattern(bulkData.value.desc, i) : '',
          group: bulkData.value.group,
          delayStart: bulkData.value.delayStart,
          autoReset: bulkData.value.autoReset,
          resetDays,
        }),
      )
    }
    // Check duplicate names
    const isDuplicateName = dataStore.checkBulkClientNames(clients.value.map((c) => c.name))
    if (isDuplicateName) {
      return
    }
    const success = await dataStore.save('clients', 'addbulk', clients.value)
    if (success) {
      emit('close')
    }
  } finally {
    loading.value = false
  }
}

function setDate(v: number): void {
  bulkData.value.expiry = v
}

function setAllInbounds(): void {
  bulkData.value.clientInbounds = sortNumericIds((props.inboundTags ?? []).map((i) => i.value))
}

watch(
  () => props.visible,
  (newValue) => {
    if (newValue) {
      resetData()
    }
  },
)
</script>
