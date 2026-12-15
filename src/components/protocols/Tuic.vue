<template>
  <v-card subtitle="TUIC">
    <v-row v-if="direction === 'out'">
      <v-col cols="12" sm="6">
        <v-text-field v-model="model.uuid" label="UUID" hide-details />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model="model.password"
          :type="showPassword ? 'text' : 'password'"
          :label="$t('types.pw')"
          hide-details
        >
          <template #append-inner>
            <v-btn
              type="button"
              :icon="showPassword ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
              variant="text"
              size="x-small"
              :aria-label="showPassword ? $t('ui.hidePassword') : $t('ui.showPassword')"
              :aria-pressed="showPassword"
              @click="showPassword = !showPassword"
            />
          </template>
        </v-text-field>
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <Network :data="model" />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-select
          v-model="model.udp_relay_mode"
          hide-details
          label="UDP Relay Mode"
          :items="['native', 'quic']"
          clearable
          @click:clear="clearUdpRelayMode"
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-switch
          v-model="model.udp_over_stream"
          color="primary"
          label="UDP Over Stream"
          hide-details
        />
      </v-col>
    </v-row>
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-select
          v-model="model.congestion_control"
          hide-details
          :label="$t('types.tuic.congControl')"
          :items="congestionControls"
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-switch
          v-model="model.zero_rtt_handshake"
          color="primary"
          label="Zero-RTT Handshake"
          hide-details
        />
      </v-col>
    </v-row>
    <v-row>
      <v-col v-if="direction === 'in'" cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="authTimeout"
          :label="$t('types.tuic.authTimeout')"
          hide-details
          type="number"
          :suffix="$t('date.s')"
          min="1"
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="heartbeat"
          :label="$t('types.tuic.hb')"
          hide-details
          type="number"
          :suffix="$t('date.s')"
          min="1"
        />
      </v-col>
    </v-row>
  </v-card>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import Network from '@/components/Network.vue'
import { type Inbound } from '@/types/inbounds'
import { type Outbound } from '@/types/outbounds'
import { formatDuration, parseDuration } from '../helpers'

interface TuicModel {
  uuid?: string
  password?: string
  network?: 'udp' | 'tcp'
  udp_relay_mode?: 'native' | 'quic'
  udp_over_stream?: boolean
  congestion_control?: '' | 'cubic' | 'new_reno' | 'bbr'
  zero_rtt_handshake?: boolean
  auth_timeout?: string
  heartbeat?: string
}

const props = defineProps<{
  data?: Inbound | Outbound | TuicModel
  direction?: 'in' | 'out' | string
}>()

const congestionControls: Array<'' | 'cubic' | 'new_reno' | 'bbr'> = ['cubic', 'new_reno', 'bbr']

const model = computed<TuicModel>(() => (props.data ?? {}) as TuicModel)
const showPassword = ref(false)

function clearUdpRelayMode(): void {
  if (!props.data) {
    return
  }
  delete model.value.udp_relay_mode
}

const authTimeout = computed<number | ''>({
  get() {
    return parseDuration(model.value.auth_timeout, 's', '')
  },
  set(newValue: number | string) {
    if (!props.data) {
      return
    }
    model.value.auth_timeout = formatDuration(newValue, 's', 1)
  },
})

const heartbeat = computed<number | ''>({
  get() {
    return parseDuration(model.value.heartbeat, 's', '')
  },
  set(newValue: number | string) {
    if (!props.data) {
      return
    }
    model.value.heartbeat = formatDuration(newValue, 's', 1)
  },
})
</script>
