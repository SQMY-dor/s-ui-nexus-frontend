<template>
  <v-card subtitle="TUIC">
    <v-row v-if="direction == 'out'">
      <v-col cols="12" sm="6">
        <v-text-field v-model="data.uuid" label="UUID" hide-details></v-text-field>
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model="data.password"
          :type="showPassword ? 'text' : 'password'"
          :label="$t('types.pw')"
          hide-details>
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
        <Network :data="data" />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-select
          hide-details
          label="UDP Relay Mode"
          :items="['native', 'quic']"
          clearable
          @click:clear="delete data.udp_relay_mode"
          v-model="data.udp_relay_mode">
        </v-select>
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-switch color="primary" label="UDP Over Stream" v-model="data.udp_over_stream" hide-details></v-switch>
      </v-col>
    </v-row>
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-select
          hide-details
          :label="$t('types.tuic.congControl')"
          :items="congestion_controls"
          v-model="data.congestion_control">
        </v-select>
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-switch color="primary" label="Zero-RTT Handshake" v-model="data.zero_rtt_handshake" hide-details></v-switch>
      </v-col>
    </v-row>
    <v-row>
      <v-col cols="12" sm="6" md="4" v-if="direction == 'in'">
        <v-text-field
          :label="$t('types.tuic.authTimeout')"
          hide-details
          type="number"
          :suffix="$t('date.s')"
          min="1"
          v-model.number="auth_timeout">
        </v-text-field>
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          :label="$t('types.tuic.hb')"
          hide-details
          type="number"
          :suffix="$t('date.s')"
          min="1"
          v-model.number="heartbeat">
        </v-text-field>
      </v-col>
    </v-row>
  </v-card>
</template>

<script lang="ts">
import Network from '@/components/Network.vue'
import { formatDuration, parseDuration } from '../helpers'

export default {
  props: ['direction', 'data'],
  data() {
    return {
      showPassword: false,
      congestion_controls: [
        "cubic","new_reno", "bbr"
      ]
    }
  },
  computed: {
    auth_timeout: {
      get() { return parseDuration(this.$props.data?.auth_timeout, 's', '') },
      set(newValue: number) { this.$props.data.auth_timeout = formatDuration(newValue, 's', 1) }
    },
    heartbeat: {
      get() { return parseDuration(this.$props.data?.heartbeat, 's', '') },
      set(newValue: number) { this.$props.data.heartbeat = formatDuration(newValue, 's', 1) }
    }
  },
  components: { Network }
}
</script>
