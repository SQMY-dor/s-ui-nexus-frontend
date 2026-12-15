<template>
  <v-card :subtitle="$t('objects.dial')" class="sui-inherit-card">
    <v-row>
      <v-col v-if="optionDetour" cols="12" sm="6" md="4">
        <v-select
          v-model="dial.detour"
          hide-details
          :label="$t('dial.detourText')"
          :items="outTags"
        />
      </v-col>
      <v-col v-if="optionBind" cols="12" sm="6" md="4">
        <v-text-field v-model="dial.bind_interface" :label="$t('dial.bindIf')" hide-details />
      </v-col>
    </v-row>
    <v-row>
      <v-col v-if="optionIPV4" cols="12" sm="6" md="4">
        <v-text-field v-model="dial.inet4_bind_address" :label="$t('dial.bindIp4')" hide-details />
      </v-col>
      <v-col v-if="optionIPV6" cols="12" sm="6" md="4">
        <v-text-field v-model="dial.inet6_bind_address" :label="$t('dial.bindIp6')" hide-details />
      </v-col>
      <v-col v-if="optionBindNoPort" cols="12" sm="6" md="4">
        <v-switch
          v-model="dial.bind_address_no_port"
          color="primary"
          :label="$t('dial.bindNoPort')"
          hide-details
        />
      </v-col>
    </v-row>
    <v-row>
      <v-col v-if="optionRM" cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="routingMark"
          label="Linux Routing Mark"
          hide-details
          type="number"
          min="0"
        />
      </v-col>
      <v-col v-if="optionRA" cols="12" sm="6" md="4">
        <v-switch
          v-model="dial.reuse_addr"
          color="primary"
          :label="$t('dial.reuseAddr')"
          hide-details
        />
      </v-col>
    </v-row>
    <v-row v-if="optionTCP">
      <v-col cols="12" sm="6" md="4">
        <v-switch v-model="dial.tcp_fast_open" color="primary" label="TCP Fast Open" hide-details />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-switch
          v-model="dial.tcp_multi_path"
          color="primary"
          label="TCP Multi Path"
          hide-details
        />
      </v-col>
    </v-row>
    <v-row v-if="optionTcpKeepAlive">
      <v-col cols="12" sm="6" md="4">
        <v-switch
          v-model="dial.disable_tcp_keep_alive"
          color="primary"
          :label="$t('dial.disableTcpKeepAlive')"
          hide-details
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field v-model="dial.tcp_keep_alive" :label="$t('dial.tcpKeepAlive')" hide-details />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model="dial.tcp_keep_alive_interval"
          :label="$t('dial.tcpKeepAliveInterval')"
          hide-details
        />
      </v-col>
    </v-row>
    <v-row>
      <v-col v-if="optionUDP" cols="12" sm="6" md="4">
        <v-switch v-model="dial.udp_fragment" color="primary" label="UDP Fragment" hide-details />
      </v-col>
      <v-col v-if="optionCT" cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="connectTimeout"
          :label="$t('dial.connTimeout')"
          hide-details
          type="number"
          min="1"
          :suffix="$t('date.s')"
        />
      </v-col>
    </v-row>
    <v-row v-if="optionDR">
      <v-col cols="12" sm="6" md="4">
        <v-select
          v-model="domainResolver"
          hide-details
          :label="$t('dial.domainResolver')"
          :items="dnsTags"
        />
      </v-col>
    </v-row>
    <v-card-actions class="pt-0">
      <v-spacer />
      <v-menu v-model="menu" :close-on-content-click="false" location="start">
        <template #activator="{ props: menuProps }">
          <v-btn v-bind="menuProps" type="button" variant="tonal">
            {{ $t('dial.options') }}
          </v-btn>
        </template>
        <v-card>
          <v-list>
            <v-list-item v-if="mode !== 'client'">
              <v-switch
                v-model="optionDetour"
                color="primary"
                :label="$t('listen.detour')"
                hide-details
              />
            </v-list-item>
            <v-list-item v-if="mode !== 'client'">
              <v-switch
                v-model="optionBind"
                color="primary"
                :label="$t('dial.bindIf')"
                hide-details
              />
            </v-list-item>
            <v-list-item v-if="mode !== 'client'">
              <v-switch
                v-model="optionIPV4"
                color="primary"
                :label="$t('dial.bindIp4')"
                hide-details
              />
            </v-list-item>
            <v-list-item v-if="mode !== 'client'">
              <v-switch
                v-model="optionIPV6"
                color="primary"
                :label="$t('dial.bindIp6')"
                hide-details
              />
            </v-list-item>
            <v-list-item v-if="mode !== 'client'">
              <v-switch
                v-model="optionBindNoPort"
                color="primary"
                :label="$t('dial.bindNoPort')"
                hide-details
              />
            </v-list-item>
            <v-list-item v-if="mode !== 'client'">
              <v-switch v-model="optionRM" color="primary" label="Routing Mark" hide-details />
            </v-list-item>
            <v-list-item v-if="mode !== 'client'">
              <v-switch
                v-model="optionRA"
                color="primary"
                :label="$t('dial.reuseAddr')"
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
                v-model="optionCT"
                color="primary"
                :label="$t('dial.connTimeout')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionTcpKeepAlive"
                color="primary"
                :label="$t('dial.tcpKeepAlive')"
                hide-details
              />
            </v-list-item>
            <v-list-item v-if="mode !== 'client'">
              <v-switch
                v-model="optionDR"
                color="primary"
                :label="$t('dial.domainResolver')"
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
import { useDataStore } from '@/store/modules/data'
import { type Dial } from '@/types/dial'
import { formatDuration, parseDuration } from './helpers'

const props = defineProps<{
  dial: Dial
  mode?: string
}>()

const dataStore = useDataStore()
const menu = ref(false)

const outTags = computed<string[]>(() => [
  ...dataStore.outbounds
    .map((outbound) => outbound.tag)
    .filter((tag): tag is string => Boolean(tag)),
  ...dataStore.endpoints
    .map((endpoint) => endpoint.tag)
    .filter((tag): tag is string => Boolean(tag)),
])

const dnsTags = computed<string[]>(
  () =>
    dataStore.config.dns?.servers
      ?.map((server) => server.tag)
      .filter((tag): tag is string => Boolean(tag)) ?? [],
)

const connectTimeout = computed<number>({
  get: () => parseDuration(props.dial.connect_timeout, 's', 5),
  set: (newValue: number) => {
    props.dial.connect_timeout = formatDuration(newValue, 's', 1) ?? '5s'
  },
})

const routingMark = computed<number>({
  get: () => props.dial.routing_mark ?? 0,
  set: (newValue: number) => {
    props.dial.routing_mark = Number.isFinite(newValue) && newValue > 0 ? Math.trunc(newValue) : 0
  },
})

const optionDetour = computed<boolean>({
  get: () => props.dial.detour !== undefined,
  set: (value: boolean) => {
    if (value) {
      props.dial.detour = outTags.value[0] ?? ''
    } else {
      delete props.dial.detour
    }
  },
})

const optionBind = computed<boolean>({
  get: () => props.dial.bind_interface !== undefined,
  set: (value: boolean) => {
    if (value) {
      props.dial.bind_interface = ''
    } else {
      delete props.dial.bind_interface
    }
  },
})

const optionIPV4 = computed<boolean>({
  get: () => props.dial.inet4_bind_address !== undefined,
  set: (value: boolean) => {
    if (value) {
      props.dial.inet4_bind_address = ''
    } else {
      delete props.dial.inet4_bind_address
    }
  },
})

const optionIPV6 = computed<boolean>({
  get: () => props.dial.inet6_bind_address !== undefined,
  set: (value: boolean) => {
    if (value) {
      props.dial.inet6_bind_address = ''
    } else {
      delete props.dial.inet6_bind_address
    }
  },
})

const optionBindNoPort = computed<boolean>({
  get: () => props.dial.bind_address_no_port !== undefined,
  set: (value: boolean) => {
    if (value) {
      props.dial.bind_address_no_port = true
    } else {
      delete props.dial.bind_address_no_port
    }
  },
})

const optionTcpKeepAlive = computed<boolean>({
  get: () =>
    props.dial.disable_tcp_keep_alive !== undefined ||
    props.dial.tcp_keep_alive !== undefined ||
    props.dial.tcp_keep_alive_interval !== undefined,
  set: (value: boolean) => {
    if (value) {
      props.dial.tcp_keep_alive = '5m'
      props.dial.tcp_keep_alive_interval = '75s'
    } else {
      delete props.dial.disable_tcp_keep_alive
      delete props.dial.tcp_keep_alive
      delete props.dial.tcp_keep_alive_interval
    }
  },
})

const optionRM = computed<boolean>({
  get: () => props.dial.routing_mark !== undefined,
  set: (value: boolean) => {
    if (value) {
      props.dial.routing_mark = 0
    } else {
      delete props.dial.routing_mark
    }
  },
})

const optionRA = computed<boolean>({
  get: () => props.dial.reuse_addr !== undefined,
  set: (value: boolean) => {
    if (value) {
      props.dial.reuse_addr = true
    } else {
      delete props.dial.reuse_addr
    }
  },
})

const optionTCP = computed<boolean>({
  get: () => props.dial.tcp_fast_open !== undefined || props.dial.tcp_multi_path !== undefined,
  set: (value: boolean) => {
    if (value) {
      props.dial.tcp_fast_open = false
      props.dial.tcp_multi_path = false
    } else {
      delete props.dial.tcp_fast_open
      delete props.dial.tcp_multi_path
    }
  },
})

const optionUDP = computed<boolean>({
  get: () => props.dial.udp_fragment !== undefined,
  set: (value: boolean) => {
    if (value) {
      props.dial.udp_fragment = true
    } else {
      delete props.dial.udp_fragment
    }
  },
})

const optionCT = computed<boolean>({
  get: () => props.dial.connect_timeout !== undefined,
  set: (value: boolean) => {
    if (value) {
      props.dial.connect_timeout = '5s'
    } else {
      delete props.dial.connect_timeout
    }
  },
})

const optionDR = computed<boolean>({
  get: () => props.dial.domain_resolver !== undefined,
  set: (value: boolean) => {
    props.dial.domain_resolver = value ? (dnsTags.value[0] ?? '') : undefined
  },
})

const domainResolver = computed<string>({
  get: () => {
    const value = props.dial.domain_resolver
    if (typeof value === 'string') {
      return value
    }
    return value?.server ?? ''
  },
  set: (value: string) => {
    props.dial.domain_resolver = value
  },
})
</script>

<style scoped>
.sui-inherit-card {
  background-color: inherit;
}
</style>
