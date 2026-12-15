<template>
  <v-card subtitle="Direct">
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <Network :data="model" />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model="model.override_address"
          :label="$t('types.direct.overrideAddr')"
          hide-details
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="overridePort"
          :label="$t('types.direct.overridePort')"
          type="number"
          min="0"
          hide-details
        />
      </v-col>
    </v-row>
  </v-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import Network from '@/components/Network.vue'
import { type Direct, type Inbound } from '@/types/inbounds'

const props = defineProps<{
  data?: Inbound
}>()

const model = computed<Direct>(() => (props.data ?? {}) as Direct)

const overridePort = computed<number | ''>({
  get() {
    return model.value.override_port ? model.value.override_port : ''
  },
  set(newValue: number | string | null | undefined) {
    if (!props.data) {
      return
    }
    const n =
      newValue === '' || newValue === null || newValue === undefined ? Number.NaN : Number(newValue)
    model.value.override_port = Number.isInteger(n) && n >= 1 && n <= 65535 ? n : undefined
  },
})
</script>
