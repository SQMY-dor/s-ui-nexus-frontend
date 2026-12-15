<template>
  <v-card subtitle="SSH">
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-text-field v-model="model.user" :label="$t('types.un')" hide-details />
      </v-col>
      <v-col v-if="!optionKey" cols="12" sm="6" md="4">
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
          </template>
        </v-text-field>
      </v-col>
    </v-row>
    <template v-if="optionKey">
      <v-row>
        <v-col cols="auto">
          <v-btn-toggle
            v-model="usePath"
            class="rounded-xl"
            density="compact"
            variant="outlined"
            mandatory
          >
            <v-btn type="button" @click="selectKeyPath">{{ $t('tls.usePath') }}</v-btn>
            <v-btn type="button" @click="selectKeyText">{{ $t('tls.useText') }}</v-btn>
          </v-btn-toggle>
        </v-col>
      </v-row>
      <v-row v-if="usePath === 0">
        <v-col cols="12" sm="6">
          <v-text-field v-model="model.private_key_path" :label="$t('tls.keyPath')" hide-details />
        </v-col>
      </v-row>
      <v-row v-else>
        <v-col cols="12" sm="6">
          <v-textarea v-model="model.private_key" :label="$t('tls.key')" hide-details />
        </v-col>
      </v-row>
      <v-row>
        <v-col cols="12" sm="6">
          <v-text-field
            v-model="model.private_key_passphrase"
            :label="$t('types.ssh.passphrase')"
            :type="showPassphrase ? 'text' : 'password'"
            hide-details
          >
            <template #append-inner>
              <v-btn
                type="button"
                :icon="showPassphrase ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
                variant="text"
                size="x-small"
                :aria-label="showPassphrase ? $t('ui.hidePassword') : $t('ui.showPassword')"
                :aria-pressed="showPassphrase"
                @click="showPassphrase = !showPassphrase"
              />
            </template>
          </v-text-field>
        </v-col>
      </v-row>
    </template>
    <v-row v-if="optionHostKey">
      <v-col cols="12" sm="6">
        <v-textarea v-model="hostKey" :label="$t('types.ssh.hostKey')" hide-details />
      </v-col>
    </v-row>
    <v-row>
      <v-col v-if="model.host_key_algorithms !== undefined" cols="12" sm="6" md="4">
        <v-text-field
          v-model="algorithms"
          :label="$t('types.ssh.algorithm') + ' ' + $t('commaSeparated')"
          hide-details
        />
      </v-col>
      <v-col v-if="model.client_version !== undefined" cols="12" sm="6" md="4">
        <v-text-field
          v-model="model.client_version"
          :label="$t('types.ssh.clientVer')"
          hide-details
        />
      </v-col>
    </v-row>
    <v-card-actions>
      <v-spacer />
      <v-menu v-model="menu" :close-on-content-click="false" location="start">
        <template #activator="{ props: activatorProps }">
          <v-btn type="button" v-bind="activatorProps" variant="tonal">
            {{ $t('types.ssh.options') }}
          </v-btn>
        </template>
        <v-card>
          <v-list>
            <v-list-item>
              <v-switch v-model="optionKey" color="primary" label="SSH Key" hide-details />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionHostKey"
                color="primary"
                :label="$t('types.ssh.hostKey')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionAlgorithms"
                color="primary"
                :label="$t('types.ssh.algorithm')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionVer"
                color="primary"
                :label="$t('types.ssh.clientVer')"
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
import { computed, ref, watch } from 'vue'
import { type Outbound, type SSH } from '@/types/outbounds'

const props = defineProps<{
  data?: Outbound | SSH
}>()

const model = computed<SSH>(() => (props.data ?? {}) as SSH)
const menu = ref(false)
const showPassword = ref(false)
const showPassphrase = ref(false)

function resolveKeyMode(target: SSH | undefined): number {
  return target?.private_key !== undefined && target?.private_key_path === undefined ? 1 : 0
}

const usePath = ref(resolveKeyMode(model.value))

watch(
  () => props.data,
  (next) => {
    showPassword.value = false
    showPassphrase.value = false
    usePath.value = resolveKeyMode(next as SSH | undefined)
  },
)

function selectKeyPath(): void {
  if (!props.data) {
    return
  }
  model.value.private_key = undefined
  model.value.private_key_path = ''
}

function selectKeyText(): void {
  if (!props.data) {
    return
  }
  model.value.private_key_path = undefined
  model.value.private_key = ''
}

const optionKey = computed<boolean>({
  get() {
    return model.value.private_key !== undefined || model.value.private_key_path !== undefined
  },
  set(v: boolean) {
    if (!props.data) {
      return
    }
    usePath.value = 0
    if (v) {
      model.value.private_key_path = ''
      delete model.value.password
    } else {
      delete model.value.private_key_path
      delete model.value.private_key
      delete model.value.private_key_passphrase
    }
  },
})

const optionHostKey = computed<boolean>({
  get() {
    return model.value.host_key !== undefined
  },
  set(v: boolean) {
    if (!props.data) {
      return
    }
    model.value.host_key = v ? [] : undefined
  },
})

const optionAlgorithms = computed<boolean>({
  get() {
    return model.value.host_key_algorithms !== undefined
  },
  set(v: boolean) {
    if (!props.data) {
      return
    }
    model.value.host_key_algorithms = v ? [] : undefined
  },
})

const optionVer = computed<boolean>({
  get() {
    return model.value.client_version !== undefined
  },
  set(v: boolean) {
    if (!props.data) {
      return
    }
    model.value.client_version = v ? 'SSH-2.0-OpenSSH_7.4p1' : undefined
  },
})

const hostKey = computed<string>({
  get() {
    const hk: unknown = model.value.host_key
    if (Array.isArray(hk)) {
      return hk.join('\n')
    }
    return typeof hk === 'string' ? hk : ''
  },
  set(v: string) {
    if (!props.data) {
      return
    }
    model.value.host_key = v.length > 0 ? v.split('\n') : []
  },
})

const algorithms = computed<string>({
  get() {
    const alg = model.value.host_key_algorithms
    return Array.isArray(alg) ? alg.join(',') : ''
  },
  set(v: string) {
    if (!props.data) {
      return
    }
    model.value.host_key_algorithms = v.length > 0 ? v.split(',') : []
  },
})
</script>
