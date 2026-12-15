<template>
  <v-row>
    <v-col cols="12" sm="6" md="4">
      <v-text-field v-model="ws.path" :label="$t('transport.path')" hide-details />
    </v-col>
    <v-col cols="12" sm="6" md="4">
      <v-text-field v-model="host" :label="$t('transport.host')" hide-details />
    </v-col>
  </v-row>
  <v-row>
    <v-col cols="12" sm="6" md="4">
      <v-text-field
        v-model.number="maxEarlyData"
        label="Max Early Data"
        type="number"
        min="0"
        hide-details
      />
    </v-col>
    <v-col cols="12" sm="6" md="4">
      <v-text-field
        v-model="ws.early_data_header_name"
        label="Early Data Header Name"
        hide-details
      />
    </v-col>
  </v-row>
  <Headers :data="transport ? ws : undefined" />
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { type Transport, type WebSocket as WebSocketTransport } from '@/types/transport'
import Headers from '../Headers.vue'
import { updateWebSocketHostHeader } from '../helpers'

const props = defineProps<{
  transport?: Partial<Transport>
}>()

const ws = computed<Partial<WebSocketTransport>>(
  () => (props.transport ?? {}) as Partial<WebSocketTransport>,
)

const maxEarlyData = computed<number | ''>({
  get: () => (ws.value.max_early_data ? ws.value.max_early_data : ''),
  set: (newValue: number | '') => {
    if (!props.transport) {
      return
    }
    const parsed = Number(newValue)
    ws.value.max_early_data =
      newValue !== '' && Number.isFinite(parsed) && parsed > 0 ? Math.trunc(parsed) : undefined
  },
})

const host = computed<string>({
  get: () => {
    const headers = ws.value.headers as Record<string, unknown> | undefined
    const value = headers?.Host
    if (Array.isArray(value)) {
      return value[0] !== null && value[0] !== undefined ? String(value[0]) : ''
    }
    return value !== null && value !== undefined ? String(value) : ''
  },
  set: (newValue: string) => {
    if (!props.transport) {
      return
    }
    ws.value.headers = updateWebSocketHostHeader(
      ws.value.headers,
      newValue,
    ) as WebSocketTransport['headers']
  },
})

onMounted(() => {
  if (!props.transport) {
    return
  }
  ws.value.early_data_header_name ??= 'Sec-WebSocket-Protocol'
  ws.value.path ??= '/'
})
</script>
