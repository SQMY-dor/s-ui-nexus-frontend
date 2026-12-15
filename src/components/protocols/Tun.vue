<template>
  <v-card subtitle="Tun">
    <v-row>
      <v-col cols="12" sm="8">
        <v-text-field
          v-model="addrs"
          :label="$t('types.tun.addr') + ' ' + $t('commaSeparated')"
          placeholder="172.18.0.1/30"
          hide-details
        />
      </v-col>
    </v-row>
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model="model.interface_name"
          :label="$t('types.tun.ifName')"
          placeholder="tun0"
          hide-details
          clearable
          @click:clear="clearInterfaceName"
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field v-model.number="model.mtu" type="number" label="MTU" hide-details />
      </v-col>
    </v-row>
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="udpTimeout"
          type="number"
          label="UDP timeout"
          min="1"
          :suffix="$t('date.m')"
          hide-details
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-select
          v-model="model.stack"
          label="Stack"
          :items="['system', 'gvisor', 'mixed']"
          hide-details
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-switch
          v-model="model.endpoint_independent_nat"
          color="primary"
          label="Independent NAT"
          hide-details
        />
      </v-col>
    </v-row>
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-switch v-model="autoRoute" color="primary" label="Auto Route" hide-details />
      </v-col>
      <v-col v-if="autoRoute" cols="12" sm="6" md="4">
        <v-switch
          v-model="model.auto_redirect"
          color="primary"
          label="Auto Redirect"
          hide-details
        />
      </v-col>
      <v-col v-if="autoRoute" cols="12" sm="6" md="4">
        <v-switch v-model="model.strict_route" color="primary" label="Strict Route" hide-details />
      </v-col>
      <v-col v-if="autoRoute && model.auto_redirect" cols="12" sm="6" md="4">
        <v-switch
          v-model="model.exclude_mptcp"
          color="primary"
          :label="$t('types.tun.excludeMptcp')"
          hide-details
        />
      </v-col>
      <v-col v-if="autoRoute && model.auto_redirect" cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="fallbackRuleIndex"
          type="number"
          :label="$t('types.tun.fallbackRuleIndex')"
          min="0"
          hide-details
        />
      </v-col>
    </v-row>
  </v-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { type Inbound, type Tun } from '@/types/inbounds'
import { formatDuration, parseDuration } from '../helpers'

const props = defineProps<{
  data?: Inbound
}>()

const model = computed<Tun>(() => (props.data ?? {}) as Tun)

function clearInterfaceName(): void {
  if (!props.data) {
    return
  }
  delete model.value.interface_name
}

const addrs = computed<string>({
  get() {
    return model.value.address?.join(',') ?? ''
  },
  set(v: string) {
    if (!props.data) {
      return
    }
    model.value.address = v.length > 0 ? v.split(',') : undefined
  },
})

const udpTimeout = computed<number>({
  get() {
    return parseDuration(model.value.udp_timeout, 'm', 5)
  },
  set(v: number | string) {
    if (!props.data) {
      return
    }
    model.value.udp_timeout = formatDuration(v, 'm', 1) ?? '5m'
  },
})

const autoRoute = computed<boolean>({
  get() {
    return model.value.auto_route ?? false
  },
  set(v: boolean) {
    if (!props.data) {
      return
    }
    model.value.auto_route = v
    if (v) {
      model.value.auto_redirect = false
      model.value.strict_route = false
    } else {
      delete model.value.auto_redirect
      delete model.value.strict_route
      delete model.value.exclude_mptcp
      delete model.value.auto_redirect_iproute2_fallback_rule_index
    }
  },
})

const fallbackRuleIndex = computed<number>({
  get() {
    return model.value.auto_redirect_iproute2_fallback_rule_index ?? 32768
  },
  set(v: number | string) {
    if (!props.data) {
      return
    }
    const val = typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.trunc(v) : undefined
    model.value.auto_redirect_iproute2_fallback_rule_index = val
  },
})
</script>
