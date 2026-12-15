<template>
  <v-card subtitle="TProxy">
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <Network :data="model" />
      </v-col>
    </v-row>
  </v-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import Network from '@/components/Network.vue'
import { type Inbound, type TProxy } from '@/types/inbounds'

const props = defineProps<{
  inbound?: Inbound
}>()

const model = computed<TProxy>(() => (props.inbound ?? {}) as TProxy)
</script>
