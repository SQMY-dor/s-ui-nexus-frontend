<template>
  <v-card subtitle="Tor">
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model="model.executable_path"
          :label="$t('types.tor.execPath')"
          hide-details
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model="model.data_directory"
          :label="$t('types.tor.dataDir')"
          hide-details
        />
      </v-col>
    </v-row>
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model="extraArgs"
          :label="$t('types.tor.extArgs') + ' ' + $t('commaSeparated')"
          hide-details
        />
      </v-col>
    </v-row>
    <div class="v-card-subtitle d-flex align-center ga-2 ma-2">
      <span>Torrc</span>
      <v-btn
        type="button"
        icon="mdi-plus"
        color="primary"
        variant="tonal"
        size="small"
        :aria-label="$t('actions.add')"
        @click="addTorrcOption"
      />
    </div>
    <v-row v-for="(torrc, index) in rows" :key="torrc.id">
      <v-col cols="auto" align-self="center">
        <v-btn
          type="button"
          icon="mdi-delete"
          color="error"
          variant="text"
          size="small"
          :aria-label="$t('actions.del')"
          @click="delTorrcOption(index)"
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model="torrc.name"
          :label="$t('objects.key')"
          hide-details
          @update:model-value="syncToData"
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model="torrc.value"
          :label="$t('objects.value')"
          hide-details
          @update:model-value="syncToData"
        />
      </v-col>
    </v-row>
  </v-card>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { type Outbound, type Tor } from '@/types/outbounds'
import { parseKeyValueMap, serializeKeyValueMap } from '../helpers'

interface TorrcRow {
  id: number
  name: string
  value: string
}

let nextTorrcRowId = 1

const props = defineProps<{
  data?: Outbound | Tor
}>()

const model = computed<Tor>(() => (props.data ?? {}) as Tor)
const rows = ref<TorrcRow[]>([])
let lastSerialized = 'null'
let lastDataRef: unknown = null

function syncFromData(target: Outbound | Tor | undefined, forceReset: boolean): void {
  const refChanged = target !== lastDataRef
  const parsed = parseKeyValueMap((target as Tor | undefined)?.torrc, false)
  const serialized = JSON.stringify(serializeKeyValueMap(parsed, false) ?? null)
  if (!forceReset && !refChanged && serialized === lastSerialized) {
    return
  }
  lastDataRef = target
  lastSerialized = serialized
  rows.value = parsed.map((entry, idx) => ({
    id: forceReset || refChanged ? nextTorrcRowId++ : (rows.value[idx]?.id ?? nextTorrcRowId++),
    name: entry.name,
    value: entry.value,
  }))
}

function syncToData(): void {
  if (!props.data) {
    return
  }
  const serialized = serializeKeyValueMap(rows.value, false)
  lastDataRef = props.data
  lastSerialized = JSON.stringify(serialized ?? null)
  model.value.torrc = serialized
}

function addTorrcOption(): void {
  rows.value.push({ id: nextTorrcRowId++, name: '', value: '' })
}

function delTorrcOption(index: number): void {
  rows.value.splice(index, 1)
  syncToData()
}

watch(
  () => props.data,
  (nextData) => {
    syncFromData(nextData, true)
  },
  { immediate: true },
)

watch(
  () => model.value.torrc,
  () => {
    syncFromData(props.data, false)
  },
  { deep: true },
)

const extraArgs = computed<string>({
  get() {
    return model.value.extra_args?.join(',') ?? ''
  },
  set(v: string) {
    if (!props.data) {
      return
    }
    model.value.extra_args = v.length > 0 ? v.split(',') : undefined
  },
})
</script>
