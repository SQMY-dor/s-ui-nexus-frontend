<template>
  <v-card subtitle="Hysteria">
    <v-row>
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
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model="model.obfs"
          :label="$t('types.hy.obfs')"
          :type="showObfs ? 'text' : 'password'"
          hide-details
        >
          <template #append-inner>
            <v-btn
              type="button"
              :icon="showObfs ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
              variant="text"
              size="x-small"
              :aria-label="showObfs ? $t('ui.hidePassword') : $t('ui.showPassword')"
              :aria-pressed="showObfs"
              @click="showObfs = !showObfs"
            />
          </template>
        </v-text-field>
      </v-col>
      <v-col v-if="direction === 'out'" cols="12" sm="6" md="4">
        <v-text-field
          v-model="model.auth_str"
          :label="$t('types.hy.auth')"
          :type="showAuth ? 'text' : 'password'"
          hide-details
        >
          <template #append-inner>
            <v-btn
              type="button"
              :icon="showAuth ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
              variant="text"
              size="x-small"
              :aria-label="showAuth ? $t('ui.hidePassword') : $t('ui.showPassword')"
              :aria-pressed="showAuth"
              @click="showAuth = !showAuth"
            />
          </template>
        </v-text-field>
      </v-col>
    </v-row>
    <v-row>
      <v-col v-if="direction === 'out'" cols="12" sm="6" md="4">
        <Network :data="model" />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-switch
          v-model="model.disable_mtu_discovery"
          color="primary"
          label="Disable MTU discovery"
          hide-details
        />
      </v-col>
    </v-row>
    <v-row>
      <v-col v-if="model.recv_window_conn !== undefined" cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="model.recv_window_conn"
          label="Recv window conn"
          hide-details
          type="number"
          min="0"
        />
      </v-col>
      <v-col v-if="model.recv_window !== undefined" cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="model.recv_window"
          label="Recv window"
          hide-details
          type="number"
          min="0"
        />
      </v-col>
      <v-col v-if="model.recv_window_client !== undefined" cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="model.recv_window_client"
          label="Recv window client"
          hide-details
          type="number"
          min="0"
        />
      </v-col>
      <v-col v-if="model.max_conn_client !== undefined" cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="model.max_conn_client"
          label="Max conn client"
          hide-details
          type="number"
          min="0"
        />
      </v-col>
    </v-row>
    <v-card-actions>
      <v-spacer />
      <v-menu v-model="menu" :close-on-content-click="false" location="start">
        <template #activator="{ props: activatorProps }">
          <v-btn type="button" v-bind="activatorProps" variant="tonal">
            {{ $t('types.hy.hyOptions') }}
          </v-btn>
        </template>
        <v-card>
          <v-list>
            <v-list-item>
              <v-switch
                v-model="optionRsvConn"
                color="primary"
                label="Recv window conn"
                hide-details
              />
            </v-list-item>
            <v-list-item v-if="direction === 'out'">
              <v-switch v-model="optionRsvWin" color="primary" label="Recv window" hide-details />
            </v-list-item>
            <v-list-item v-if="direction === 'in'">
              <v-switch
                v-model="optionRsvClnt"
                color="primary"
                label="Recv window client"
                hide-details
              />
            </v-list-item>
            <v-list-item v-if="direction === 'in'">
              <v-switch
                v-model="optionMaxConn"
                color="primary"
                label="Max conn client"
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
import Network from '@/components/Network.vue'
import { type Inbound } from '@/types/inbounds'
import { type Outbound } from '@/types/outbounds'

interface HysteriaModel {
  up_mbps?: number
  down_mbps?: number
  down?: string | number
  obfs?: string
  auth_str?: string
  network?: 'udp' | 'tcp'
  disable_mtu_discovery?: boolean
  recv_window_conn?: number
  recv_window?: number
  recv_window_client?: number
  max_conn_client?: number
}

const props = defineProps<{
  data?: Inbound | Outbound | HysteriaModel
  direction?: 'in' | 'out' | string
}>()

const model = computed<HysteriaModel>(() => (props.data ?? {}) as HysteriaModel)
const menu = ref(false)
const showObfs = ref(false)
const showAuth = ref(false)

const optionRsvConn = computed<boolean>({
  get() {
    return model.value.recv_window_conn !== undefined
  },
  set(v: boolean) {
    if (!props.data) {
      return
    }
    model.value.recv_window_conn = v ? 15728640 : undefined
  },
})

const optionRsvWin = computed<boolean>({
  get() {
    return model.value.recv_window !== undefined
  },
  set(v: boolean) {
    if (!props.data) {
      return
    }
    model.value.recv_window = v ? 67108864 : undefined
  },
})

const optionRsvClnt = computed<boolean>({
  get() {
    return model.value.recv_window_client !== undefined
  },
  set(v: boolean) {
    if (!props.data) {
      return
    }
    model.value.recv_window_client = v ? 67108864 : undefined
  },
})

const optionMaxConn = computed<boolean>({
  get() {
    return model.value.max_conn_client !== undefined
  },
  set(v: boolean) {
    if (!props.data) {
      return
    }
    model.value.max_conn_client = v ? 1024 : undefined
  },
})

const downMbps = computed<number>({
  get() {
    return model.value.down_mbps ? model.value.down_mbps : 0
  },
  set(newValue: number | string | null | undefined) {
    if (!props.data) {
      return
    }
    const n =
      newValue === '' || newValue === null || newValue === undefined ? Number.NaN : Number(newValue)
    if (Number.isFinite(n) && n > 0) {
      model.value.down_mbps = n
      model.value.down = `${n} Mbps`
    } else {
      model.value.down_mbps = 0
      model.value.down = '0 Mbps'
    }
  },
})

const upMbps = computed<number>({
  get() {
    return model.value.up_mbps ? model.value.up_mbps : 0
  },
  set(newValue: number | string) {
    if (!props.data) {
      return
    }
    const n = typeof newValue === 'number' ? newValue : Number(newValue)
    model.value.up_mbps = Number.isFinite(n) && n > 0 ? n : 0
  },
})
</script>
