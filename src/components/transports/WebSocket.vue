<template>
  <v-row>
    <v-col cols="12" sm="6" md="4">
      <v-text-field
      :label="$t('transport.path')"
      hide-details
      v-model="transport.path">
      </v-text-field>
    </v-col>
    <v-col cols="12" sm="6" md="4">
      <v-text-field
      :label="$t('transport.host')"
      hide-details
      v-model="host">
      </v-text-field>
    </v-col>
  </v-row>
  <v-row>
    <v-col cols="12" sm="6" md="4">
      <v-text-field
      label="Max Early Data"
      hide-details
      type="number"
      min="0"
      v-model.number="max_early_data">
      </v-text-field>
    </v-col>
    <v-col cols="12" sm="6" md="4">
      <v-text-field
      label="Early Data Header Name"
      hide-details
      v-model="transport.early_data_header_name">
      </v-text-field>
    </v-col>
  </v-row>
  <Headers :data="transport" />
</template>

<script lang="ts">
import { WebSocket } from '../../types/transport'
import Headers from '../Headers.vue'
import { updateWebSocketHostHeader } from '../helpers'
export default {
  props: ['transport'],
  data() {
    return {
    }
  },
  computed: {
    WS(): WebSocket {
      return <WebSocket> (this.$props.transport ?? {})
    },
    max_early_data: {
      get() { return this.WS.max_early_data ? this.WS.max_early_data : '' },
      set(newValue: number) {
        if (!this.$props.transport) return
        this.$props.transport.max_early_data = Number.isFinite(newValue) && newValue > 0 ? Math.trunc(newValue) : undefined
      }
    },
    host: {
      get() {
        const value = (this.WS.headers as Record<string, any> | undefined)?.Host
        if (Array.isArray(value)) return value[0] ?? ''
        return value ? String(value) : ''
      },
      set(newValue: string) {
        if (!this.$props.transport) return
        this.$props.transport.headers = updateWebSocketHostHeader(this.WS.headers, newValue)
      }
    },
  },
  mounted() {
    if (!this.$props.transport) return
    this.WS.early_data_header_name ??= 'Sec-WebSocket-Protocol'
    this.WS.path ??= '/'
  },
  components: { Headers }
}
</script>