<template>
  <v-card :subtitle="$t('objects.transport')">
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-switch v-model="tpEnable" color="primary" :label="$t('transport.enable')" hide-details />
      </v-col>
      <v-col v-if="tpEnable" cols="12" sm="6" md="4">
        <v-select
          v-model="transportType"
          hide-details
          :label="$t('type')"
          :items="transportItems"
        />
      </v-col>
    </v-row>
    <Http v-if="transport.type === TrspTypes.HTTP" :transport="transport" />
    <WebSocket v-if="transport.type === TrspTypes.WebSocket" :transport="transport" />
    <GRPC v-if="transport.type === TrspTypes.gRPC" :transport="transport" />
    <HttpUpgrade v-if="transport.type === TrspTypes.HTTPUpgrade" :transport="transport" />
  </v-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { TrspTypes, type Transport as TransportConfig, type TrspType } from '@/types/transport'
import GRPC from './transports/gRPC.vue'
import Http from './transports/Http.vue'
import HttpUpgrade from './transports/HttpUpgrade.vue'
import WebSocket from './transports/WebSocket.vue'

interface TransportTarget {
  transport?: Partial<TransportConfig>
}

const props = defineProps<{
  data?: TransportTarget
}>()

const transportItems: ReadonlyArray<{ title: string; value: TrspType }> = Object.entries(
  TrspTypes,
).map(([title, value]) => ({ title, value }))

const transport = computed<Partial<TransportConfig>>(
  () => (props.data?.transport ?? {}) as Partial<TransportConfig>,
)

const tpEnable = computed<boolean>({
  get: () => {
    const current = props.data?.transport
    return (
      current !== null &&
      current !== undefined &&
      typeof current === 'object' &&
      Object.hasOwn(current, 'type')
    )
  },
  set: (newValue: boolean) => {
    if (!props.data) {
      return
    }
    props.data.transport = newValue ? { type: 'http' } : {}
  },
})

const transportType = computed<TrspType | undefined>({
  get: () => transport.value.type,
  set: (newValue: TrspType | undefined) => {
    if (!props.data || !newValue) {
      return
    }
    props.data.transport = { type: newValue }
  },
})
</script>
