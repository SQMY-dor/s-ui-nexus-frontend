<template>
  <v-card :subtitle="$t('objects.multiplex')">
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-switch v-model="muxEnable" color="primary" :label="$t('mux.enable')" hide-details />
      </v-col>
      <template v-if="muxEnable && mux">
        <template v-if="direction === 'out'">
          <v-col cols="12" sm="6" md="4">
            <v-select
              v-model="mux.protocol"
              hide-details
              :items="['smux', 'yamux', 'h2mux']"
              :label="$t('protocol')"
              clearable
              @click:clear="delete mux.protocol"
            />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <v-text-field
              v-model.number="maxConnections"
              :label="$t('mux.maxConn')"
              hide-details
              type="number"
              min="0"
            />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <v-text-field
              v-model.number="minStreams"
              :label="$t('mux.minStr')"
              hide-details
              type="number"
              min="0"
            />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <v-text-field
              v-model.number="maxStreams"
              :label="$t('mux.maxStr')"
              hide-details
              type="number"
              :min="minStreams"
            />
          </v-col>
        </template>
        <v-col cols="12" sm="6" md="4">
          <v-switch v-model="padding" color="primary" :label="$t('mux.padding')" hide-details />
        </v-col>
        <v-col cols="12" sm="6" md="4">
          <v-switch
            v-model="brutalEnable"
            color="primary"
            :label="$t('mux.enableBrutal')"
            hide-details
          />
        </v-col>
      </template>
    </v-row>
    <v-row v-if="mux?.brutal?.enabled">
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="upMbps"
          :label="$t('stats.upload')"
          hide-details
          type="number"
          min="0"
          :suffix="$t('stats.Mbps')"
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="downMbps"
          :label="$t('stats.download')"
          hide-details
          type="number"
          :suffix="$t('stats.Mbps')"
          min="0"
        />
      </v-col>
    </v-row>
  </v-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { type oMultiplex } from '@/types/multiplex'

interface MultiplexTarget {
  multiplex?: Partial<oMultiplex>
}

const props = defineProps<{
  data: MultiplexTarget
  direction?: 'in' | 'out' | string
}>()

const mux = computed<Partial<oMultiplex> | null>(() => props.data.multiplex ?? null)

const muxEnable = computed<boolean>({
  get: () => Boolean(mux.value?.enabled),
  set: (newValue: boolean) => {
    props.data.multiplex = newValue ? { enabled: newValue } : undefined
  },
})

const maxConnections = computed<number>({
  get: () => mux.value?.max_connections ?? 0,
  set: (newValue: number) => {
    if (!mux.value) {
      return
    }
    mux.value.max_connections =
      Number.isFinite(newValue) && newValue > 0 ? Math.trunc(newValue) : undefined
  },
})

const minStreams = computed<number>({
  get: () => mux.value?.min_streams ?? 0,
  set: (newValue: number) => {
    if (!mux.value) {
      return
    }
    mux.value.min_streams =
      Number.isFinite(newValue) && newValue > 0 ? Math.trunc(newValue) : undefined
  },
})

const maxStreams = computed<number>({
  get: () => mux.value?.max_streams ?? 0,
  set: (newValue: number) => {
    if (!mux.value) {
      return
    }
    mux.value.max_streams =
      Number.isFinite(newValue) && newValue > 0 ? Math.trunc(newValue) : undefined
  },
})

const padding = computed<boolean>({
  get: () => Boolean(mux.value?.padding),
  set: (newValue: boolean) => {
    if (!mux.value) {
      return
    }
    mux.value.padding = newValue ? true : undefined
  },
})

const brutalEnable = computed<boolean>({
  get: () => Boolean(mux.value?.brutal?.enabled),
  set: (newValue: boolean) => {
    if (!mux.value) {
      return
    }
    mux.value.brutal = newValue ? { enabled: newValue, up_mbps: 100, down_mbps: 100 } : undefined
  },
})

const parseRate = (raw: unknown): number => {
  const n = raw === '' || raw === null || raw === undefined ? Number.NaN : Number(raw)
  return Number.isFinite(n) && n > 0 ? n : 0
}

const downMbps = computed<number, unknown>({
  get: () => mux.value?.brutal?.down_mbps ?? 0,
  set: (newValue: unknown) => {
    if (mux.value?.brutal) {
      mux.value.brutal.down_mbps = parseRate(newValue)
    }
  },
})

const upMbps = computed<number, unknown>({
  get: () => mux.value?.brutal?.up_mbps ?? 0,
  set: (newValue: unknown) => {
    if (mux.value?.brutal) {
      mux.value.brutal.up_mbps = parseRate(newValue)
    }
  },
})
</script>
