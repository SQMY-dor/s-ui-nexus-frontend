<template>
  <v-card v-if="outJson" :subtitle="$t('pages.basics')">
    <v-row>
      <v-col v-if="type === InTypes.SOCKS" cols="12" sm="6" md="4">
        <v-select
          v-model="outJson.version"
          hide-details
          :items="['4', '4a', '5']"
          :label="$t('version')"
        />
      </v-col>
      <v-col v-if="needNetwork" cols="12" sm="6" md="4">
        <Network :data="outJson" />
      </v-col>
      <v-col v-if="needUot" cols="12" sm="6" md="4">
        <UoT :data="outJson" />
      </v-col>
      <v-col v-if="type === InTypes.HTTP" cols="12" sm="6" md="4">
        <v-text-field v-model="outJson.path" :label="$t('transport.path')" hide-details />
      </v-col>
      <v-col v-if="type === InTypes.VMess || type === InTypes.VLESS" cols="12" sm="6" md="4">
        <v-select
          v-model="packetEncoding"
          hide-details
          :label="$t('types.vless.udpEnc')"
          :items="['none', 'packetaddr', 'xudp']"
        />
      </v-col>
      <template v-if="type === InTypes.VMess">
        <v-col cols="12" sm="6" md="4">
          <v-select
            v-model="outJson.security"
            hide-details
            :label="$t('types.vmess.security')"
            :items="vmessSecurities"
          />
        </v-col>
        <v-col cols="12" sm="6" md="4">
          <v-switch
            v-model="outJson.global_padding"
            color="primary"
            :label="$t('types.vmess.globalPadding')"
            hide-details
          />
        </v-col>
        <v-col cols="12" sm="6" md="4">
          <v-switch
            v-model="outJson.authenticated_length"
            color="primary"
            :label="$t('types.vmess.authLen')"
            hide-details
          />
        </v-col>
      </template>
      <v-col v-if="type === InTypes.Hysteria" cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="outJson.recv_window"
          label="Recv window"
          hide-details
          type="number"
          min="0"
        />
      </v-col>
      <template v-if="type === InTypes.TUIC">
        <v-col cols="12" sm="6" md="4">
          <v-select
            v-model="outJson.udp_relay_mode"
            hide-details
            label="UDP Relay Mode"
            :items="['native', 'quic']"
            clearable
            @click:clear="delete outJson.udp_relay_mode"
          />
        </v-col>
        <v-col cols="12" sm="6" md="4">
          <v-switch
            v-model="outJson.udp_over_stream"
            color="primary"
            label="UDP Over Stream"
            hide-details
          />
        </v-col>
      </template>
    </v-row>
    <v-row v-if="isHysteria">
      <v-col cols="12" sm="8">
        <v-text-field
          v-model="serverPorts"
          :label="$t('rule.portRange') + ' ' + $t('commaSeparated')"
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="hopInterval"
          :label="$t('ruleset.interval')"
          type="number"
          min="0"
          :suffix="$t('date.s')"
        />
      </v-col>
    </v-row>
    <Headers v-if="type === InTypes.HTTP" :data="outJson" />
    <AnyTls v-if="type === InTypes.AnyTls" :data="outJson" direction="out_json" />
    <Naive v-if="type === InTypes.Naive" :data="outJson" direction="out_json" />
  </v-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { InTypes, type InType, type InboundOutJson } from '@/types/inbounds'
import Headers from './Headers.vue'
import { formatDuration, parseDuration } from './helpers'
import Network from './Network.vue'
import AnyTls from './protocols/AnyTls.vue'
import Naive from './protocols/Naive.vue'
import UoT from './UoT.vue'

interface OutJsonHost {
  out_json?: InboundOutJson
}

const props = defineProps<{
  inData: OutJsonHost
  type: InType | string
}>()

const vmessSecurities: readonly string[] = [
  'auto',
  'none',
  'zero',
  'aes-128-gcm',
  'aes-128-ctr',
  'chacha20-poly1305',
]

const haveNetwork: readonly string[] = [
  InTypes.SOCKS,
  InTypes.Shadowsocks,
  InTypes.VMess,
  InTypes.Trojan,
  InTypes.Hysteria,
  InTypes.VLESS,
  InTypes.TUIC,
  InTypes.Hysteria2,
]

const haveUot: readonly string[] = [InTypes.SOCKS, InTypes.Shadowsocks]

const outJson = computed<InboundOutJson | undefined>(() => props.inData.out_json)
const needNetwork = computed<boolean>(() => haveNetwork.includes(props.type))
const needUot = computed<boolean>(() => haveUot.includes(props.type))
const isHysteria = computed<boolean>(
  () => props.type === InTypes.Hysteria || props.type === InTypes.Hysteria2,
)

const packetEncoding = computed<string>({
  get: () =>
    outJson.value?.packet_encoding !== undefined ? outJson.value.packet_encoding : 'none',
  set: (value: string) => {
    if (!outJson.value) {
      return
    }
    outJson.value.packet_encoding = value !== 'none' ? value : undefined
  },
})

const serverPorts = computed<string>({
  get: () => outJson.value?.server_ports?.join(',') ?? '',
  set: (value: string) => {
    if (!outJson.value) {
      return
    }
    outJson.value.server_ports = value.length > 0 ? value.split(',') : undefined
  },
})

const hopInterval = computed<number>({
  get: () => parseDuration(outJson.value?.hop_interval, 's', 0),
  set: (value: number) => {
    if (!outJson.value) {
      return
    }
    outJson.value.hop_interval = formatDuration(value, 's', 1)
  },
})
</script>
