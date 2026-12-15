<template>
  <v-card class="sui-ssmapi-card border" rounded="lg">
    <v-card-subtitle class="sui-ssmapi-header">
      <span>Shadowsocks API</span>
      <v-btn
        type="button"
        color="primary"
        variant="tonal"
        size="small"
        icon="mdi-plus"
        :aria-label="$t('actions.add')"
        @click="addServer"
      />
    </v-card-subtitle>
    <v-row v-for="(server, index) in rows" :key="server.id" align="center">
      <v-col cols="auto">
        <v-btn
          type="button"
          color="error"
          variant="text"
          size="small"
          icon="mdi-delete-outline"
          :aria-label="$t('actions.del')"
          @click="delServer(index)"
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model="server.name"
          :label="$t('transport.path')"
          hide-details
          @update:model-value="syncToData"
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-select
          v-model="server.value"
          :label="$t('objects.inbound')"
          :items="ssTags ?? []"
          hide-details
          @update:model-value="syncToData"
        />
      </v-col>
    </v-row>
  </v-card>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { parseKeyValueMap, serializeKeyValueMap } from '../helpers'

interface ServerRow {
  id: number
  name: string
  value: string
}

interface SsmApiServiceData {
  servers?: Record<string, string>
}

let nextServerRowId = 1

const props = defineProps<{
  data?: SsmApiServiceData
  ssTags?: string[]
}>()

const rows = ref<ServerRow[]>([])
const lastSerialized = ref('null')
const lastDataRef = ref<unknown>(null)

const syncFromData = (target: SsmApiServiceData | undefined, forceReset: boolean): void => {
  const refChanged = target !== lastDataRef.value
  const parsed = parseKeyValueMap(target?.servers, false)
  const serialized = JSON.stringify(serializeKeyValueMap(parsed, false) ?? null)
  if (!forceReset && !refChanged && serialized === lastSerialized.value) {
    return
  }
  lastDataRef.value = target
  lastSerialized.value = serialized
  rows.value = parsed.map((entry, idx) => ({
    id: forceReset || refChanged ? nextServerRowId++ : (rows.value[idx]?.id ?? nextServerRowId++),
    name: entry.name,
    value: entry.value,
  }))
}

const syncToData = (): void => {
  if (!props.data) {
    return
  }
  const serialized = serializeKeyValueMap(rows.value, false)
  lastDataRef.value = props.data
  lastSerialized.value = JSON.stringify(serialized ?? null)
  props.data.servers = serialized
}

const addServer = (): void => {
  const existing = new Set(rows.value.map((r) => r.name))
  let suffix = rows.value.length
  let path = `/ss${suffix}`
  while (existing.has(path)) {
    suffix++
    path = `/ss${suffix}`
  }
  rows.value.push({
    id: nextServerRowId++,
    name: path,
    value: props.ssTags?.[0] || '',
  })
  syncToData()
}

const delServer = (index: number): void => {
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
  () => props.data?.servers,
  () => {
    syncFromData(props.data, false)
  },
  { deep: true },
)
</script>

<style scoped>
.sui-ssmapi-card {
  padding-block: 8px;
  padding-inline: 8px;
}

.sui-ssmapi-header {
  display: flex;
  align-items: center;
  gap: 8px;
}
</style>
