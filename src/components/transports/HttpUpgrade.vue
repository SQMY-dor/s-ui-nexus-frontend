<template>
  <v-row>
    <v-col cols="12" sm="6" md="4">
      <v-text-field v-model="httpUpgrade.host" :label="$t('transport.hosts')" hide-details />
    </v-col>
    <v-col cols="12" sm="6" md="4">
      <v-text-field v-model="httpUpgrade.path" :label="$t('transport.path')" hide-details />
    </v-col>
  </v-row>
  <Headers :data="transport ? httpUpgrade : undefined" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { type HTTPUpgrade, type Transport } from '@/types/transport'
import Headers from '../Headers.vue'

const props = defineProps<{
  transport?: Partial<Transport>
}>()

const httpUpgrade = computed<Partial<HTTPUpgrade>>(
  () => (props.transport ?? {}) as Partial<HTTPUpgrade>,
)
</script>
