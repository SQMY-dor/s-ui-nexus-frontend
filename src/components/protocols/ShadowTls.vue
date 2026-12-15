<template>
  <v-card subtitle="ShadowTls">
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-select
          v-model="version"
          hide-details
          :items="[1, 2, 3]"
          :label="$t('version')"
          :disabled="(model.id ?? 0) > 0"
        />
      </v-col>
      <v-col v-if="model.password !== undefined" cols="12" sm="6" md="4">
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
      <v-col v-if="version === 3" cols="12" sm="6" md="4">
        <v-select
          v-model="model.wildcard_sni"
          label="Wildcard SNI"
          :items="['off', 'authed', 'all']"
          clearable
          hide-details
          @click:clear="clearWildcardSni"
        />
      </v-col>
    </v-row>
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-text-field v-model="handshakeServer" :label="$t('types.shdwTls.hs')" hide-details />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="serverPort"
          :label="$t('out.port')"
          type="number"
          min="1"
          max="65535"
          hide-details
        />
      </v-col>
    </v-row>
    <Dial v-if="model.handshake" :dial="model.handshake" />
    <v-row v-if="model.handshake_for_server_name !== undefined">
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model="handshakeServerInput"
          :label="$t('types.shdwTls.addHS')"
          hide-details
        >
          <template #append>
            <v-btn
              type="button"
              icon="mdi-plus"
              color="primary"
              variant="tonal"
              size="small"
              :disabled="!canAddHandshakeServer"
              :aria-label="$t('types.shdwTls.addHS')"
              @click="addHandshakeServer"
            />
          </template>
        </v-text-field>
      </v-col>
    </v-row>
    <v-card
      v-for="(value, key) in model.handshake_for_server_name"
      :key="key"
      border
      density="compact"
      class="ma-2"
      color="background"
    >
      <v-card-title class="d-flex align-center justify-space-between">
        <span class="text-truncate">{{ key }}</span>
        <v-btn
          type="button"
          icon="mdi-delete"
          color="error"
          variant="text"
          size="small"
          :aria-label="$t('actions.del')"
          @click="delHandshakeServer(String(key))"
        />
      </v-card-title>
      <v-row>
        <v-col cols="12" sm="6" md="4">
          <v-text-field v-model="value.server" :label="$t('types.shdwTls.hs')" hide-details />
        </v-col>
        <v-col cols="12" sm="6" md="4">
          <v-text-field
            v-model.number="value.server_port"
            :label="$t('out.port')"
            type="number"
            min="1"
            max="65535"
            hide-details
          />
        </v-col>
      </v-row>
      <Dial :dial="value" />
    </v-card>
  </v-card>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { type Inbound, type ShadowTLS } from '@/types/inbounds'
import Dial from '../Dial.vue'
import { isSafeObjectKey } from '../helpers'

const props = defineProps<{
  data?: Inbound
  direction?: string
}>()

const model = computed<ShadowTLS>(() => (props.data ?? {}) as ShadowTLS)
const handshakeServerInput = ref('')
const showPassword = ref(false)

function ensureHandshake(): ShadowTLS['handshake'] {
  if (!model.value.handshake) {
    model.value.handshake = { server: '', server_port: 443 }
  }
  return model.value.handshake
}

function addHandshakeServer(): void {
  const host = handshakeServerInput.value.trim()
  if (!props.data || !isSafeObjectKey(host)) {
    return
  }
  if (!model.value.handshake_for_server_name) {
    model.value.handshake_for_server_name = {}
  }
  model.value.handshake_for_server_name[host] = { server: '', server_port: 443 }
  handshakeServerInput.value = ''
}

function delHandshakeServer(key: string): void {
  if (
    model.value.handshake_for_server_name &&
    Object.prototype.hasOwnProperty.call(model.value.handshake_for_server_name, key)
  ) {
    delete model.value.handshake_for_server_name[key]
  }
}

function clearWildcardSni(): void {
  if (!props.data) {
    return
  }
  delete model.value.wildcard_sni
}

const canAddHandshakeServer = computed<boolean>(() =>
  isSafeObjectKey(handshakeServerInput.value.trim()),
)

const version = computed<1 | 2 | 3>({
  get() {
    return model.value.version ?? 3
  },
  set(newValue: 1 | 2 | 3) {
    if (!props.data) {
      return
    }
    switch (newValue) {
      case 1:
        delete model.value.password
        delete model.value.handshake_for_server_name
        delete model.value.wildcard_sni
        break
      case 2:
        if (model.value.password === undefined) {
          model.value.password = ''
        }
        if (!model.value.handshake_for_server_name) {
          model.value.handshake_for_server_name = {}
        }
        delete model.value.wildcard_sni
        break
      case 3:
        delete model.value.password
        if (!model.value.handshake_for_server_name) {
          model.value.handshake_for_server_name = {}
        }
        if (model.value.wildcard_sni === '') {
          delete model.value.wildcard_sni
        }
        break
    }
    model.value.version = newValue
  },
})

const handshakeServer = computed<string>({
  get() {
    return model.value.handshake?.server ?? ''
  },
  set(v: string) {
    if (!props.data) {
      return
    }
    ensureHandshake().server = v
  },
})

const serverPort = computed<number>({
  get() {
    return model.value.handshake?.server_port ? model.value.handshake.server_port : 443
  },
  set(newValue: number | string | null | undefined) {
    if (!props.data) {
      return
    }
    const n =
      newValue === '' || newValue === null || newValue === undefined ? Number.NaN : Number(newValue)
    ensureHandshake().server_port = Number.isInteger(n) && n >= 1 && n <= 65535 ? n : 443
  },
})

onMounted(() => {
  version.value = model.value.version ?? 3
})
</script>
