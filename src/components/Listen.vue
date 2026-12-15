<template>
  <v-card :subtitle="$t('objects.listen')">
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-text-field v-model="data.listen" :label="$t('in.addr')" hide-details required />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="data.listen_port"
          :label="$t('in.port')"
          hide-details
          type="number"
          min="1"
          max="65535"
          required
        />
      </v-col>
    </v-row>
    <v-row>
      <v-col v-if="optionDetour" cols="12" sm="6" md="4">
        <v-select
          v-model="data.detour"
          :label="$t('listen.detourText')"
          hide-details
          :items="inTags"
        />
      </v-col>
    </v-row>
    <v-row v-if="optionTCP">
      <v-col cols="12" sm="6" md="4">
        <v-switch v-model="data.tcp_fast_open" color="primary" label="TCP Fast Open" hide-details />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-switch
          v-model="data.tcp_multi_path"
          color="primary"
          label="TCP Multi Path"
          hide-details
        />
      </v-col>
    </v-row>
    <v-row v-if="optionUDP">
      <v-col cols="12" sm="6" md="4">
        <v-switch v-model="data.udp_fragment" color="primary" label="UDP Fragment" hide-details />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="udpTimeout"
          label="UDP NAT expiration"
          hide-details
          type="number"
          min="1"
          :suffix="$t('date.m')"
        />
      </v-col>
    </v-row>
    <v-row v-if="optionTcpKeepAlive">
      <v-col cols="12" sm="6" md="4">
        <v-switch
          v-model="data.disable_tcp_keep_alive"
          color="primary"
          :label="$t('listen.disableTcpKeepAlive')"
          hide-details
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model="data.tcp_keep_alive"
          :label="$t('listen.tcpKeepAlive')"
          hide-details
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model="data.tcp_keep_alive_interval"
          :label="$t('listen.tcpKeepAliveInterval')"
          hide-details
        />
      </v-col>
    </v-row>
    <v-card-actions class="pt-0">
      <v-spacer />
      <v-menu v-model="menu" :close-on-content-click="false" location="start">
        <template #activator="{ props: menuProps }">
          <v-btn v-bind="menuProps" type="button" variant="tonal">
            {{ $t('listen.options') }}
          </v-btn>
        </template>
        <v-card>
          <v-list>
            <v-list-item>
              <v-switch
                v-model="optionDetour"
                color="primary"
                :label="$t('listen.detour')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionTCP"
                color="primary"
                :label="$t('listen.tcpOptions')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionUDP"
                color="primary"
                :label="$t('listen.udpOptions')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionTcpKeepAlive"
                color="primary"
                :label="$t('listen.tcpKeepAlive')"
                hide-details
              />
            </v-list-item>
          </v-list>
        </v-card>
      </v-menu>
    </v-card-actions>
  </v-card>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { type Listen } from '@/types/inbounds'
import { formatDuration, parseDuration } from './helpers'

const props = defineProps<{
  data: Partial<Listen>
  inTags?: string[]
}>()

const menu = ref(false)

const udpTimeout = computed<number>({
  get: () => parseDuration(props.data.udp_timeout, 'm', 5),
  set: (newValue: number) => {
    props.data.udp_timeout = formatDuration(newValue, 'm', 1) ?? '5m'
  },
})

const optionTCP = computed<boolean>({
  get: () => props.data.tcp_fast_open !== undefined || props.data.tcp_multi_path !== undefined,
  set: (value: boolean) => {
    props.data.tcp_fast_open = value ? false : undefined
    props.data.tcp_multi_path = value ? false : undefined
  },
})

const optionUDP = computed<boolean>({
  get: () => props.data.udp_fragment !== undefined || props.data.udp_timeout !== undefined,
  set: (value: boolean) => {
    props.data.udp_fragment = value ? false : undefined
    props.data.udp_timeout = value ? '5m' : undefined
  },
})

const optionDetour = computed<boolean>({
  get: () => props.data.detour !== undefined,
  set: (value: boolean) => {
    props.data.detour = value ? (props.inTags?.[0] ?? '') : undefined
  },
})

const optionTcpKeepAlive = computed<boolean>({
  get: () =>
    props.data.disable_tcp_keep_alive !== undefined ||
    props.data.tcp_keep_alive !== undefined ||
    props.data.tcp_keep_alive_interval !== undefined,
  set: (value: boolean) => {
    if (value) {
      props.data.tcp_keep_alive = '5m'
      props.data.tcp_keep_alive_interval = '75s'
    } else {
      delete props.data.disable_tcp_keep_alive
      delete props.data.tcp_keep_alive
      delete props.data.tcp_keep_alive_interval
    }
  },
})
</script>
