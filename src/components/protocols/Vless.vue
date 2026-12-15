<template>
  <v-card subtitle="VLESS">
    <v-row>
      <v-col cols="12" sm="6">
        <v-text-field v-model="model.uuid" label="UUID" hide-details />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-select
          v-model="model.flow"
          hide-details
          :label="$t('types.vless.flow')"
          :items="['', 'xtls-rprx-vision']"
        />
      </v-col>
    </v-row>
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-select
          v-model="packetEncoding"
          hide-details
          :label="$t('types.vless.udpEnc')"
          :items="['none', 'packetaddr', 'xudp']"
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <Network :data="model" />
      </v-col>
    </v-row>
  </v-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import Network from '@/components/Network.vue'
import { type Outbound, type VLESS } from '@/types/outbounds'

const props = defineProps<{
  data?: Outbound | VLESS
}>()

const model = computed<VLESS>(() => (props.data ?? {}) as VLESS)

const packetEncoding = computed<string>({
  get() {
    return model.value.packet_encoding !== undefined ? model.value.packet_encoding : 'none'
  },
  set(newValue: string) {
    if (!props.data) {
      return
    }
    model.value.packet_encoding = newValue !== 'none' ? newValue : undefined
  },
})
</script>
