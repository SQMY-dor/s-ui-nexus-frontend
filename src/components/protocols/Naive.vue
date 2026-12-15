<template>
  <v-card>
    <v-card-subtitle v-if="direction !== 'out_json'">Naive</v-card-subtitle>
    <!-- Inbound -->
    <template v-if="direction === 'in'">
      <v-row>
        <v-col cols="12" sm="6" md="4">
          <Network :data="model" />
        </v-col>
        <v-col cols="12" sm="6" md="4">
          <v-select
            v-model="model.quic_congestion_control"
            hide-details
            :label="$t('types.naive.quicCongestion')"
            :items="inbCngs"
            clearable
            @click:clear="clearQuicCongestion"
          />
        </v-col>
      </v-row>
    </template>
    <!-- Outbound -->
    <template v-if="direction === 'out' || direction === 'out_json'">
      <v-row v-if="direction === 'out'">
        <v-col cols="12" sm="6" md="4">
          <v-text-field v-model="model.username" :label="$t('types.un')" hide-details />
        </v-col>
        <v-col cols="12" sm="6" md="4">
          <v-text-field
            v-model="model.password"
            :label="$t('types.pw')"
            hide-details
            :type="showPassword ? 'text' : 'password'"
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
      </v-row>
      <v-row>
        <v-col cols="12" sm="6" md="4">
          <v-text-field
            v-model.number="insecureConcurrency"
            :label="$t('types.naive.insecureConcurrency')"
            type="number"
            min="0"
            hide-details
          />
        </v-col>
        <v-col cols="12" sm="6" md="4">
          <v-switch
            v-model="udpOverTcp"
            color="primary"
            :label="$t('types.naive.udpOverTcp')"
            hide-details
          />
        </v-col>
      </v-row>
      <v-row v-if="direction === 'out'">
        <v-col cols="12" sm="6" md="4">
          <v-switch
            v-model="model.quic"
            color="primary"
            :label="$t('types.naive.quic')"
            hide-details
          />
        </v-col>
        <v-col v-if="model.quic" cols="12" sm="6" md="4">
          <v-select
            v-model="model.quic_congestion_control"
            hide-details
            :label="$t('types.naive.quicCongestion')"
            :items="outCngs"
            clearable
            @click:clear="clearQuicCongestion"
          />
        </v-col>
      </v-row>
      <Headers :data="extraHeaders" />
    </template>
  </v-card>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import Headers from '@/components/Headers.vue'
import Network from '@/components/Network.vue'
import { type Inbound, type InboundOutJson } from '@/types/inbounds'
import { type Outbound } from '@/types/outbounds'

interface NaiveModel {
  network?: 'udp' | 'tcp'
  username?: string
  password?: string
  insecure_concurrency?: number
  extra_headers?: Record<string, string | string[]>
  udp_over_tcp?: boolean | { enabled?: boolean; version?: number }
  quic?: boolean
  quic_congestion_control?: string
}

interface HeadersCarrier {
  headers?: Record<string, string | string[]>
}

const props = defineProps<{
  data?: Inbound | Outbound | InboundOutJson | NaiveModel
  direction?: 'in' | 'out' | 'out_json' | string
}>()

const inbCngs = [
  { title: 'BBR', value: 'bbr' },
  { title: 'BBR Standard', value: 'bbr_standard' },
  { title: 'BBRv2', value: 'bbr2' },
  { title: 'BBRv2 variant', value: 'bbr2_variant' },
  { title: 'Cubic', value: 'cubic' },
  { title: 'New Reno', value: 'reno' },
]

const outCngs = [
  { title: 'BBR', value: 'bbr' },
  { title: 'BBR2', value: 'bbr2' },
  { title: 'Cubic', value: 'cubic' },
  { title: 'Reno', value: 'reno' },
]

const model = computed<NaiveModel>(() => (props.data ?? {}) as NaiveModel)
const showPassword = ref(false)

function clearQuicCongestion(): void {
  if (!props.data) {
    return
  }
  delete model.value.quic_congestion_control
}

const udpOverTcp = computed<boolean>({
  get() {
    const uot = model.value.udp_over_tcp
    if (uot === true) {
      return true
    }
    return Boolean(uot && typeof uot === 'object' && uot.enabled)
  },
  set(v: boolean) {
    if (!props.data) {
      return
    }
    model.value.udp_over_tcp = v ? { enabled: true } : false
  },
})

const insecureConcurrency = computed<number>({
  get() {
    return model.value.insecure_concurrency ?? 0
  },
  set(v: number | string) {
    if (!props.data) {
      return
    }
    const n = typeof v === 'number' ? v : Number(v)
    model.value.insecure_concurrency = Number.isFinite(n) && n > 0 ? Math.trunc(n) : undefined
  },
})

const extraHeaders = computed<HeadersCarrier>(() => {
  const target = props.data ? model.value : undefined
  return new Proxy<HeadersCarrier>(
    {},
    {
      get(_obj, prop) {
        if (prop === 'headers') {
          return target?.extra_headers
        }
        return undefined
      },
      set(_obj, prop, value: Record<string, string | string[]> | undefined) {
        if (prop === 'headers') {
          if (target) {
            target.extra_headers = value
          }
          return true
        }
        return false
      },
    },
  )
})
</script>
