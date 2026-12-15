<template>
  <v-card :subtitle="$t('objects.tls')">
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-select v-model="inbound.tls_id" :label="$t('template')" :items="tlsItems" hide-details />
      </v-col>
    </v-row>
  </v-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

interface InTlsTarget {
  tls_id?: number
}

interface TlsOption {
  id: number
  name: string
}

interface TlsSelectItem {
  title: string
  value: number
}

const props = defineProps<{
  inbound: InTlsTarget
  tlsConfigs?: TlsOption[]
}>()

const { t } = useI18n()

const tlsItems = computed<TlsSelectItem[]>(() => [
  { title: t('none'), value: 0 },
  ...(props.tlsConfigs ?? []).map((item) => ({ title: item.name, value: item.id })),
])
</script>
