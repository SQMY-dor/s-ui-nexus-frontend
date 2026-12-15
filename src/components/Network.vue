<template>
  <v-select v-model="network" hide-details :label="$t('network')" :items="networks" />
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface NetworkTarget {
  network?: 'tcp' | 'udp' | string
}

const props = defineProps<{
  data: NetworkTarget
}>()

const networks: ReadonlyArray<{ title: string; value: '' | 'tcp' | 'udp' }> = [
  { title: 'TCP/UDP', value: '' },
  { title: 'TCP', value: 'tcp' },
  { title: 'UDP', value: 'udp' },
]

const network = computed<string>({
  get: () => props.data.network ?? '',
  set: (value: string) => {
    props.data.network = value !== '' ? value : undefined
  },
})
</script>
