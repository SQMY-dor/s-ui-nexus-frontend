<template>
  <v-card>
    <v-card-subtitle v-if="direction !== 'out_json'">AnyTls</v-card-subtitle>
    <v-row v-if="direction === 'in'">
      <v-col cols="12" sm="8">
        <v-textarea v-model="paddingScheme" label="Padding scheme" auto-grow hide-details />
      </v-col>
    </v-row>
    <v-row v-else>
      <v-col v-if="direction === 'out'" cols="12" sm="8">
        <v-text-field
          v-model="model.password"
          :label="$t('types.pw')"
          :type="showPassword ? 'text' : 'password'"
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
        <v-text-field
          v-model.number="idleInterval"
          :label="$t('types.anytls.idleInterval')"
          type="number"
          min="0"
          hide-details
          :suffix="$t('date.s')"
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="idleTimeout"
          :label="$t('types.anytls.idleTimeout')"
          type="number"
          min="0"
          hide-details
          :suffix="$t('date.s')"
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="minIdle"
          :label="$t('types.anytls.minIdle')"
          type="number"
          min="0"
          hide-details
        />
      </v-col>
    </v-row>
  </v-card>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { type Inbound, type InboundOutJson } from '@/types/inbounds'
import { type Outbound } from '@/types/outbounds'
import { formatDuration, parseDuration } from '../helpers'

interface AnyTlsModel {
  padding_scheme?: string[]
  password?: string
  idle_session_check_interval?: string
  idle_session_timeout?: string
  min_idle_session?: number
}

const props = defineProps<{
  data?: Inbound | Outbound | InboundOutJson | AnyTlsModel
  direction?: 'in' | 'out' | 'out_json' | string
}>()

const model = computed<AnyTlsModel>(() => (props.data ?? {}) as AnyTlsModel)
const showPassword = ref(false)

const paddingScheme = computed<string>({
  get() {
    const scheme = model.value.padding_scheme
    return scheme && scheme.length > 0 ? scheme.join('\n') : ''
  },
  set(v: string) {
    if (!props.data) {
      return
    }
    model.value.padding_scheme = v.length > 0 ? v.split('\n') : undefined
  },
})

const idleInterval = computed<number>({
  get() {
    return parseDuration(model.value.idle_session_check_interval, 's', 30)
  },
  set(v: number | string) {
    if (!props.data) {
      return
    }
    model.value.idle_session_check_interval = formatDuration(v, 's', 1)
  },
})

const idleTimeout = computed<number>({
  get() {
    return parseDuration(model.value.idle_session_timeout, 's', 30)
  },
  set(v: number | string) {
    if (!props.data) {
      return
    }
    model.value.idle_session_timeout = formatDuration(v, 's', 1)
  },
})

const minIdle = computed<number>({
  get() {
    return model.value.min_idle_session !== undefined ? model.value.min_idle_session : 0
  },
  set(v: number | string) {
    if (!props.data) {
      return
    }
    const n = typeof v === 'number' ? v : Number(v)
    model.value.min_idle_session = Number.isFinite(n) && n > 0 ? Math.trunc(n) : undefined
  },
})
</script>
