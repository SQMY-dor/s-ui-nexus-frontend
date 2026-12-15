<template>
  <v-select v-model="udpOverTcp" hide-details label="UDP over TCP" :items="versions" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

interface UotConfig {
  enabled?: boolean
  version?: number
}

interface UotTarget {
  udp_over_tcp?: boolean | UotConfig
}

const props = defineProps<{
  data: UotTarget
}>()

const { t } = useI18n()

const versions = computed<Array<{ title: string; value: number }>>(() => [
  { title: t('disable'), value: 0 },
  { title: '1', value: 1 },
  { title: '2', value: 2 },
])

const udpOverTcp = computed<number>({
  get: () => {
    const uot = props.data.udp_over_tcp
    if (uot === true) {
      return 2
    }
    if (uot && typeof uot === 'object' && uot.enabled) {
      return uot.version ?? 2
    }
    return 0
  },
  set: (value: number) => {
    props.data.udp_over_tcp = value > 0 ? { enabled: true, version: value } : undefined
  },
})
</script>
