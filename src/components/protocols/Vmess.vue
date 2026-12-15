<template>
  <v-card subtitle="VMESS">
    <v-row>
      <v-col cols="12" sm="6">
        <v-text-field v-model="model.uuid" label="UUID" hide-details />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="model.alter_id"
          label="Alter ID"
          hide-details
          type="number"
          min="0"
        />
      </v-col>
    </v-row>
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-select
          v-model="model.security"
          hide-details
          :label="$t('types.vmess.security')"
          :items="securities"
        />
      </v-col>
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
      <v-col cols="12" sm="6" md="4">
        <v-switch
          v-model="model.global_padding"
          color="primary"
          :label="$t('types.vmess.globalPadding')"
          hide-details
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-switch
          v-model="model.authenticated_length"
          color="primary"
          :label="$t('types.vmess.authLen')"
          hide-details
        />
      </v-col>
    </v-row>
  </v-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import Network from '@/components/Network.vue'
import { type Outbound, type VMESS } from '@/types/outbounds'

type VmessModel = Omit<VMESS, 'alter_id'> & {
  alter_id?: number
}

const props = defineProps<{
  data?: Outbound | VMESS | VmessModel
}>()

const securities: string[] = [
  'auto',
  'none',
  'zero',
  'aes-128-gcm',
  'aes-128-ctr',
  'chacha20-poly1305',
]

const model = computed<VmessModel>(() => (props.data ?? {}) as VmessModel)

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
