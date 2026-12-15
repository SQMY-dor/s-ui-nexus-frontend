<template>
  <v-row>
    <v-col cols="12" sm="6" md="4">
      <v-text-field v-model="hosts" :label="$t('transport.hosts')" hide-details />
    </v-col>
    <v-col cols="12" sm="6" md="4">
      <v-text-field v-model="httpTransport.path" :label="$t('transport.path')" hide-details />
    </v-col>
    <v-col cols="12" sm="6" md="4">
      <v-select
        v-model="httpTransport.method"
        :label="$t('transport.httpMethod')"
        clearable
        :items="methodList"
        hide-details
        @click:clear="clearMethod"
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
  <Headers :data="transport ? httpTransport : undefined" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { type HTTP, type Transport } from '@/types/transport'
import Headers from '../Headers.vue'
import { formatDuration, parseDuration } from '../helpers'

const methodList: string[] = ['POST', 'GET', 'PUT', 'PATCH', 'DELETE']

const props = defineProps<{
  transport?: Partial<Transport>
}>()

const httpTransport = computed<Partial<HTTP>>(() => (props.transport ?? {}) as Partial<HTTP>)

const clearMethod = (): void => {
  if (!props.transport) {
    return
  }
  delete httpTransport.value.method
}

const hosts = computed<string>({
  get: () => (httpTransport.value.host ? httpTransport.value.host.join(',') : ''),
  set: (newValue: string) => {
    if (!props.transport) {
      return
    }
    httpTransport.value.host = newValue.length > 0 ? newValue.split(',') : []
  },
})

const idleTimeout = computed<number | ''>({
  get: () => parseDuration(httpTransport.value.idle_timeout, 's', ''),
  set: (newValue: number | '') => {
    if (!props.transport) {
      return
    }
    httpTransport.value.idle_timeout = formatDuration(newValue, 's', 1)
  },
})

const pingTimeout = computed<number | ''>({
  get: () => parseDuration(httpTransport.value.ping_timeout, 's', ''),
  set: (newValue: number | '') => {
    if (!props.transport) {
      return
    }
    httpTransport.value.ping_timeout = formatDuration(newValue, 's', 1)
  },
})
</script>
