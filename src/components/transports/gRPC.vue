<template>
  <v-row>
    <v-col cols="12" sm="6" md="4">
      <v-text-field
        v-model="grpc.service_name"
        :label="$t('transport.grpcServiceName')"
        hide-details
      />
    </v-col>
    <v-col cols="12" sm="6" md="4">
      <v-switch
        v-model="grpc.permit_without_stream"
        color="primary"
        :label="$t('transport.grpcPws')"
        hide-details
      />
    </v-col>
  </v-row>
  <v-row>
    <v-col cols="12" sm="6" md="4">
      <v-text-field
        v-model.number="idleTimeout"
        :label="$t('transport.idleTimeout')"
        type="number"
        suffix="s"
        min="1"
        hide-details
      />
    </v-col>
    <v-col cols="12" sm="6" md="4">
      <v-text-field
        v-model.number="pingTimeout"
        :label="$t('transport.pingTimeout')"
        type="number"
        suffix="s"
        min="1"
        hide-details
      />
    </v-col>
  </v-row>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { type gRPC as GrpcTransport, type Transport } from '@/types/transport'
import { formatDuration, parseDuration } from '../helpers'

const props = defineProps<{
  transport?: Partial<Transport>
}>()

const grpc = computed<Partial<GrpcTransport>>(
  () => (props.transport ?? {}) as Partial<GrpcTransport>,
)

const idleTimeout = computed<number | ''>({
  get: () => parseDuration(grpc.value.idle_timeout, 's', ''),
  set: (newValue: number | '') => {
    if (!props.transport) {
      return
    }
    grpc.value.idle_timeout = formatDuration(newValue, 's', 1)
  },
})

const pingTimeout = computed<number | ''>({
  get: () => parseDuration(grpc.value.ping_timeout, 's', ''),
  set: (newValue: number | '') => {
    if (!props.transport) {
      return
    }
    grpc.value.ping_timeout = formatDuration(newValue, 's', 1)
  },
})
</script>
