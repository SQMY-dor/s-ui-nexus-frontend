<template>
  <v-alert type="info" variant="tonal" class="my-3" :text="$t('types.warp.directHelp')" />

  <template v-if="(model.id ?? 0) > 0">
    <v-list density="compact" class="mb-3">
      <v-list-item :title="$t('types.warp.deviceId')" :subtitle="model.ext?.device_id || '—'" />
      <v-list-item :title="$t('types.wg.localIp')" :subtitle="addressList || '—'" />
      <v-list-item :title="$t('types.warp.peerEndpoint')" :subtitle="peerEndpoint || '—'" />
    </v-list>
    <v-text-field
      v-model="licenseValue"
      :type="showLicense && licenseValue ? 'text' : 'password'"
      :label="$t('types.warp.licenseKey')"
      :placeholder="licenseIsRedacted ? $t('types.warp.savedSecret') : ''"
      :hint="$t('types.warp.licenseHelp')"
      persistent-hint
    >
      <template v-if="licenseValue" #append-inner>
        <v-btn
          type="button"
          :icon="showLicense ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
          size="small"
          variant="text"
          :aria-label="showLicense ? $t('ui.hidePassword') : $t('ui.showPassword')"
          :aria-pressed="showLicense"
          @click.stop="showLicense = !showLicense"
        />
      </template>
    </v-text-field>
  </template>

  <template v-else>
    <v-alert type="warning" variant="tonal" class="mb-3">
      {{ $t('types.warp.registrationNotice') }}
      <a
        href="https://www.cloudflare.com/application/terms/"
        target="_blank"
        rel="noopener noreferrer"
      >
        {{ $t('types.warp.termsLink') }}
      </a>
    </v-alert>
    <v-checkbox v-model="warpTermsAccepted" color="primary" :label="$t('types.warp.acceptTerms')" />
  </template>

  <v-divider class="my-4" />
  <div class="text-subtitle-1 mb-2">{{ $t('types.warp.runtimeOptions') }}</div>
  <v-row>
    <v-col cols="12" sm="6" md="4">
      <v-text-field v-model.number="mtuValue" label="MTU" type="number" min="576" />
    </v-col>
    <v-col cols="12" sm="6" md="4">
      <v-text-field
        v-model.number="udpTimeout"
        :label="$t('types.wg.udpTimeout')"
        type="number"
        min="0"
        :suffix="$t('date.m')"
      />
    </v-col>
    <v-col cols="12" sm="6" md="4">
      <v-text-field
        v-model.number="workersValue"
        :label="$t('types.wg.worker')"
        type="number"
        min="1"
        clearable
      />
    </v-col>
    <v-col cols="12" md="6">
      <v-switch
        v-model="systemEnabled"
        color="primary"
        :label="$t('types.wg.sysIf')"
        :hint="$t('types.wg.systemHelp')"
        persistent-hint
      />
    </v-col>
    <v-col v-if="systemEnabled" cols="12" md="6">
      <v-text-field v-model="interfaceName" :label="$t('types.wg.ifName')" />
    </v-col>
  </v-row>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { type Endpoint, type Warp } from '@/types/endpoints'
import {
  REDACTED_SECRET,
  formatDuration,
  isStoredSecretRedacted,
  isVisibleSecret,
  parseDuration,
  readEditableSecret,
} from '../helpers'

const props = defineProps<{
  data?: Endpoint | Warp
}>()

const model = computed<Warp>(() => (props.data ?? {}) as Warp)
const showLicense = ref(false)
const hadStoredLicense = ref(false)

watch(
  () => props.data,
  (next) => {
    const warp = next as Warp | undefined
    showLicense.value = false
    hadStoredLicense.value = isStoredSecretRedacted(
      warp?.ext?.license_key,
      warp?.ext?.license_key_set,
    )
  },
  { immediate: true },
)

const addressList = computed<string>(() => (model.value.address ?? []).join(', '))

const peerEndpoint = computed<string>(() => {
  const peer = model.value.peers?.[0]
  if (!peer?.address) {
    return ''
  }
  const host = String(peer.address).includes(':') ? `[${peer.address}]` : peer.address
  return peer.port ? `${host}:${peer.port}` : host
})

const licenseIsRedacted = computed<boolean>(() =>
  isStoredSecretRedacted(model.value.ext?.license_key, model.value.ext?.license_key_set),
)

const licenseValue = computed<string>({
  get() {
    return readEditableSecret(model.value.ext?.license_key)
  },
  set(value: string) {
    if (!props.data) {
      return
    }
    if (!model.value.ext) {
      model.value.ext = {}
    }
    if (isVisibleSecret(value)) {
      model.value.ext.license_key = value
      model.value.ext.license_key_set = true
    } else if (hadStoredLicense.value) {
      model.value.ext.license_key = REDACTED_SECRET
      model.value.ext.license_key_set = true
    } else {
      delete model.value.ext.license_key
      model.value.ext.license_key_set = false
    }
  },
})

const mtuValue = computed<number>({
  get() {
    return model.value.mtu ?? 1280
  },
  set(value: number | string) {
    if (!props.data) {
      return
    }
    const n = typeof value === 'number' ? value : Number(value)
    model.value.mtu = Number.isFinite(n) && n > 0 ? Math.trunc(n) : undefined
  },
})

const workersValue = computed<number | ''>({
  get() {
    return model.value.workers ?? ''
  },
  set(value: number | string | null | undefined) {
    if (!props.data) {
      return
    }
    const n = value === '' || value === null || value === undefined ? Number.NaN : Number(value)
    model.value.workers = Number.isInteger(n) && n >= 1 ? n : undefined
  },
})

const systemEnabled = computed<boolean>({
  get() {
    return Boolean(model.value.system)
  },
  set(value: boolean) {
    if (!props.data) {
      return
    }
    model.value.system = value
  },
})

const warpTermsAccepted = computed<boolean>({
  get() {
    return model.value.warp_terms_accepted ?? Boolean((model.value.id ?? 0) > 0)
  },
  set(value: boolean) {
    if (!props.data) {
      return
    }
    model.value.warp_terms_accepted = value
  },
})

const interfaceName = computed<string>({
  get() {
    return model.value.name ?? ''
  },
  set(value: string) {
    if (!props.data) {
      return
    }
    model.value.name = value.trim() || undefined
  },
})

const udpTimeout = computed<number>({
  get() {
    return parseDuration(model.value.udp_timeout, 'm', 5)
  },
  set(value: number | string) {
    if (!props.data) {
      return
    }
    model.value.udp_timeout = formatDuration(value, 'm', 1)
  },
})
</script>
