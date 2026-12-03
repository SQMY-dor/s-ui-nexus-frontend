<template>
  <v-card subtitle="ShadowTls">
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-select
          hide-details
          :items="[1,2,3]"
          :label="$t('version')"
          :disabled="data?.id > 0"
          v-model="version">
        </v-select>
      </v-col>
      <v-col cols="12" sm="6" md="4" v-if="data?.password != undefined">
        <v-text-field
          :label="$t('types.pw')"
          :type="showPassword ? 'text' : 'password'"
          hide-details
          v-model="data.password">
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
      <v-col cols="12" sm="6" md="4" v-if="version === 3">
        <v-select
          label="Wildcard SNI"
          :items="['off', 'authed', 'all']"
          clearable
          hide-details
          @click:clear="clearWildcardSni"
          v-model="Inbound.wildcard_sni">
        </v-select>
      </v-col>
    </v-row>
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          :label="$t('types.shdwTls.hs')"
          hide-details
          v-model="handshakeServer">
        </v-text-field>
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          :label="$t('out.port')"
          type="number"
          min="1"
          max="65535"
          hide-details
          v-model.number="server_port">
        </v-text-field>
      </v-col>
    </v-row>
    <Dial v-if="Inbound.handshake" :dial="Inbound.handshake" />
    <v-row v-if="Inbound.handshake_for_server_name != undefined">
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          :label="$t('types.shdwTls.addHS')"
          hide-details
          v-model="handshake_server">
          <template v-slot:append>
            <v-chip
              color="primary"
              density="compact"
              variant="elevated"
              :disabled="!canAddHandshakeServer"
              @click="addHandshakeServer()">
              <v-icon icon="mdi-plus" />
            </v-chip>
          </template>
        </v-text-field>
      </v-col>
    </v-row>
    <v-card
      v-for="(value, key) in Inbound.handshake_for_server_name"
      :key="key"
      border
      density="compact"
      style="margin: 5px;"
      color="background">
      <v-card-title>
        <v-row>
          <v-col>{{ key }}
            <v-icon icon="mdi-delete" color="error" size="small"
              @click="delHandshakeServer(String(key))" />
          </v-col>
        </v-row>
      </v-card-title>
      <v-row>
        <v-col cols="12" sm="6" md="4">
          <v-text-field
            :label="$t('types.shdwTls.hs')"
            hide-details
            v-model="value.server">
          </v-text-field>
        </v-col>
        <v-col cols="12" sm="6" md="4">
          <v-text-field
            :label="$t('out.port')"
            type="number"
            min="1"
            max="65535"
            hide-details
            v-model.number="value.server_port">
          </v-text-field>
        </v-col>
      </v-row>
      <Dial :dial="value" />
    </v-card>
  </v-card>
</template>

<script lang="ts">
import { ShadowTLS } from '@/types/inbounds'
import Dial from '../Dial.vue'
import { isSafeObjectKey } from '../helpers'

export default {
  props: ['data'],
  data() {
    return {
      handshake_server: '',
      showPassword: false,
    }
  },
  methods: {
    ensureHandshake() {
      if (!this.Inbound.handshake) {
        this.Inbound.handshake = { server: '', server_port: 443 }
      }
      return this.Inbound.handshake
    },
    addHandshakeServer() {
      const host = this.handshake_server.trim()
      if (!isSafeObjectKey(host)) return
      if (!this.data.handshake_for_server_name) {
        this.data.handshake_for_server_name = {}
      }
      this.data.handshake_for_server_name[host] = { server: '', server_port: 443 }
      this.handshake_server = ''
    },
    delHandshakeServer(key: string) {
      if (this.Inbound.handshake_for_server_name && Object.prototype.hasOwnProperty.call(this.Inbound.handshake_for_server_name, key)) {
        delete this.Inbound.handshake_for_server_name[key]
      }
    },
    clearWildcardSni() {
      delete this.Inbound.wildcard_sni
    },
  },
  mounted() {
    this.version = this.Inbound.version ?? 3
  },
  computed: {
    canAddHandshakeServer(): boolean {
      return isSafeObjectKey(this.handshake_server.trim())
    },
    version: {
      get() {
        return this.Inbound.version ?? 3
      },
      set(newValue: any) {
        switch (newValue) {
          case 1:
            delete this.Inbound.password
            delete this.Inbound.handshake_for_server_name
            delete this.Inbound.wildcard_sni
            break
          case 2:
            if (this.Inbound.password == undefined) {
              this.Inbound.password = ""
            }
            if (!this.Inbound.handshake_for_server_name) {
              this.Inbound.handshake_for_server_name = {}
            }
            delete this.Inbound.wildcard_sni
            break
          case 3:
            delete this.Inbound.password
            if (!this.Inbound.handshake_for_server_name) {
              this.Inbound.handshake_for_server_name = {}
            }
            if (this.Inbound.wildcard_sni === '') {
              delete this.Inbound.wildcard_sni
            }
            break
        }
        this.Inbound.version = newValue
      }
    },
    Inbound(): ShadowTLS {
      return <ShadowTLS>(this.$props.data ?? {})
    },
    handshakeServer: {
      get(): string { return this.Inbound.handshake?.server ?? '' },
      set(v: string) {
        this.ensureHandshake().server = v
      }
    },
    server_port: {
      get() { return this.Inbound.handshake?.server_port ? this.Inbound.handshake.server_port : 443 },
      set(newValue: any) {
        const n = newValue === '' || newValue == null ? Number.NaN : Number(newValue)
        this.ensureHandshake().server_port = Number.isInteger(n) && n >= 1 && n <= 65535 ? n : 443
      }
    },
  },
  components: { Dial }
}
</script>
