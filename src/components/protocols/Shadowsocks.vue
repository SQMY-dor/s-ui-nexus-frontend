<template>
  <v-card subtitle="Shadowsocks">
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-select
          v-model="model.method"
          hide-details
          :label="$t('in.ssMethod')"
          :items="ssMethods"
          @update:model-value="handleMethodChange"
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <Network :data="model" />
      </v-col>
      <v-col v-if="direction === 'out'" cols="12" sm="6" md="4">
        <UoT :data="model" />
      </v-col>
      <v-col v-if="direction === 'in'" cols="12" sm="6" md="4">
        <v-switch
          v-model="model.managed"
          color="primary"
          :label="$t('in.ssManageable')"
          hide-details
        />
      </v-col>
    </v-row>
    <v-row v-if="model.method !== 'none' || direction === 'out'">
      <v-col cols="12" sm="8">
        <v-text-field
          v-model="model.password"
          :type="showPassword ? 'text' : 'password'"
          :label="$t('types.pw')"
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
            <v-btn
              v-if="direction === 'in'"
              type="button"
              icon="mdi-refresh"
              variant="text"
              size="x-small"
              :aria-label="$t('actions.generate')"
              @click="changeMethod(model.method ?? '')"
            />
          </template>
        </v-text-field>
      </v-col>
    </v-row>
  </v-card>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import Network from '@/components/Network.vue'
import UoT from '@/components/UoT.vue'
import { RandomUtil } from '@/plugins/randomUtil'
import { type Inbound } from '@/types/inbounds'
import { type Outbound } from '@/types/outbounds'

interface ShadowsocksModel {
  method?: string
  password?: string
  network?: 'udp' | 'tcp'
  managed?: boolean
  udp_over_tcp?: false | { enabled: true; version?: number }
}

const props = defineProps<{
  data?: Inbound | Outbound | ShadowsocksModel
  direction?: 'in' | 'out' | string
}>()

const ssMethods: string[] = [
  'none',
  'aes-128-gcm',
  'aes-192-gcm',
  'aes-256-gcm',
  'chacha20-ietf-poly1305',
  'xchacha20-ietf-poly1305',
  '2022-blake3-aes-128-gcm',
  '2022-blake3-aes-256-gcm',
  '2022-blake3-chacha20-poly1305',
]

const model = computed<ShadowsocksModel>(() => (props.data ?? {}) as ShadowsocksModel)
const showPassword = ref(false)

function changeMethod(ssMethod: string): void {
  if (!ssMethod || !props.data) {
    return
  }
  if (ssMethod.startsWith('2022')) {
    model.value.password =
      ssMethod === '2022-blake3-aes-128-gcm'
        ? RandomUtil.randomShadowsocksPassword(16)
        : RandomUtil.randomShadowsocksPassword(32)
  } else if (ssMethod === 'none') {
    delete model.value.password
  } else {
    model.value.password = RandomUtil.randomSeq(10)
  }
}

function handleMethodChange(value: string | null | undefined): void {
  if (props.direction === 'in' && typeof value === 'string') {
    changeMethod(value)
  }
}
</script>
