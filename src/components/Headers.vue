<template>
  <v-card>
    <v-card-text>
      <div class="sui-headers-bar">
        <span class="text-subtitle-2 text-medium-emphasis">{{ $t('objects.headers') }}</span>
        <v-btn
          type="button"
          icon="mdi-plus"
          color="primary"
          variant="tonal"
          size="small"
          :aria-label="$t('actions.add')"
          @click="addHeader"
        />
      </div>
      <v-row v-for="(header, index) in rows" :key="header.id">
        <v-col cols="12" sm="6" md="4">
          <v-text-field
            v-model="header.name"
            :label="$t('objects.key')"
            hide-details
            @update:model-value="syncToData"
          />
        </v-col>
        <v-col cols="12" sm="6" md="4">
          <v-text-field
            v-model="header.value"
            :label="$t('objects.value')"
            hide-details
            @update:model-value="syncToData"
          >
            <template #append>
              <v-btn
                type="button"
                icon="mdi-delete-outline"
                color="error"
                variant="text"
                size="small"
                :aria-label="$t('actions.del')"
                @click="delHeader(index)"
              />
            </template>
          </v-text-field>
        </v-col>
      </v-row>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { parseKeyValueMap, serializeKeyValueMap } from './helpers'

interface HeaderRow {
  id: number
  name: string
  value: string
}

interface HeadersTarget {
  headers?: Record<string, string | string[] | undefined>
}

let nextHeaderRowId = 1

const props = defineProps<{
  data?: HeadersTarget | null
}>()

const rows = ref<HeaderRow[]>([])
const lastSerialized = ref('null')
const lastDataRef = ref<unknown>(null)

const syncFromData = (target: HeadersTarget | null | undefined, forceReset: boolean): void => {
  const refChanged = target !== lastDataRef.value
  const parsed = parseKeyValueMap(target?.headers, true)
  const serialized = JSON.stringify(serializeKeyValueMap(parsed, true) ?? null)
  if (!forceReset && !refChanged && serialized === lastSerialized.value) {
    return
  }
  lastDataRef.value = target ?? null
  lastSerialized.value = serialized
  rows.value = parsed.map((entry, idx) => ({
    id: forceReset || refChanged ? nextHeaderRowId++ : (rows.value[idx]?.id ?? nextHeaderRowId++),
    name: entry.name,
    value: entry.value,
  }))
}

const syncToData = (): void => {
  if (!props.data) {
    return
  }
  const serialized = serializeKeyValueMap(rows.value, true)
  lastDataRef.value = props.data
  lastSerialized.value = JSON.stringify(serialized ?? null)
  props.data.headers = serialized
}

const addHeader = (): void => {
  rows.value.push({ id: nextHeaderRowId++, name: '', value: '' })
}

const delHeader = (index: number): void => {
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
  () => props.data?.headers,
  () => {
    syncFromData(props.data, false)
  },
  { deep: true },
)
</script>

<style scoped>
.sui-headers-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-block-end: 12px;
}
</style>
