<template>
  <v-alert type="info" variant="tonal" class="my-3" :text="$t('types.warp.directHelp')" />

  <template v-if="data?.id > 0">
    <v-list density="compact" class="mb-3">
      <v-list-item :title="$t('types.warp.deviceId')" :subtitle="data.ext?.device_id || '—'" />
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
      <a href="https://www.cloudflare.com/application/terms/" target="_blank" rel="noopener noreferrer">{{ $t('types.warp.termsLink') }}</a>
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
      <v-text-field v-model.number="udpTimeout" :label="$t('types.wg.udpTimeout')" type="number" min="0" :suffix="$t('date.m')" />
    </v-col>
    <v-col cols="12" sm="6" md="4">
      <v-text-field v-model.number="workersValue" :label="$t('types.wg.worker')" type="number" min="1" clearable />
    </v-col>
    <v-col cols="12" md="6">
      <v-switch v-model="systemEnabled" color="primary" :label="$t('types.wg.sysIf')" :hint="$t('types.wg.systemHelp')" persistent-hint />
    </v-col>
    <v-col v-if="systemEnabled" cols="12" md="6">
      <v-text-field v-model="interfaceName" :label="$t('types.wg.ifName')" />
    </v-col>
  </v-row>
</template>

<script lang="ts">
import {
  REDACTED_SECRET,
  formatDuration,
  isStoredSecretRedacted,
  isVisibleSecret,
  parseDuration,
  readEditableSecret,
} from '../helpers'

export default {
  props: ['data'],
  data() {
    return {
      showLicense: false,
      hadStoredLicense: false,
    }
  },
  watch: {
    data: {
      immediate: true,
      handler(d: any) {
        this.showLicense = false
        this.hadStoredLicense = isStoredSecretRedacted(d?.ext?.license_key, d?.ext?.license_key_set)
      },
    },
  },
  computed: {
    addressList() {
      return (this.data?.address || []).join(', ')
    },
    peerEndpoint() {
      const peer = this.data?.peers?.[0]
      if (!peer?.address) return ''
      const host = String(peer.address).includes(':') ? `[${peer.address}]` : peer.address
      return peer.port ? `${host}:${peer.port}` : host
    },
    licenseIsRedacted(): boolean {
      return isStoredSecretRedacted(this.data?.ext?.license_key, this.data?.ext?.license_key_set)
    },
    licenseValue: {
      get(): string {
        return readEditableSecret(this.data?.ext?.license_key)
      },
      set(value: string) {
        if (!this.data) return
        if (!this.data.ext) this.data.ext = {}
        if (isVisibleSecret(value)) {
          this.data.ext.license_key = value
          this.data.ext.license_key_set = true
        } else if (this.hadStoredLicense) {
          this.data.ext.license_key = REDACTED_SECRET
          this.data.ext.license_key_set = true
        } else {
          delete this.data.ext.license_key
          this.data.ext.license_key_set = false
        }
      },
    },
    mtuValue: {
      get() { return this.data?.mtu ?? 1280 },
      set(value: number) {
        if (!this.data) return
        this.data.mtu = Number.isFinite(value) && value > 0 ? Math.trunc(value) : undefined
      },
    },
    workersValue: {
      get() { return this.data?.workers ?? '' },
      set(value: number | string | null) {
        if (!this.data) return
        const n = value === '' || value == null ? Number.NaN : Number(value)
        this.data.workers = Number.isInteger(n) && n >= 1 ? n : undefined
      },
    },
    systemEnabled: {
      get(): boolean { return Boolean(this.data?.system) },
      set(value: boolean) {
        if (!this.data) return
        this.data.system = value
      },
    },
    warpTermsAccepted: {
      get(): boolean { return this.data?.warp_terms_accepted ?? Boolean(this.data?.id > 0) },
      set(value: boolean) {
        if (!this.data) return
        this.data.warp_terms_accepted = value
      },
    },
    interfaceName: {
      get() { return this.data?.name || '' },
      set(value: string) {
        if (!this.data) return
        this.data.name = value.trim() || undefined
      },
    },
    udpTimeout: {
      get() { return parseDuration(this.data?.udp_timeout, 'm', 5) },
      set(value: number) {
        if (!this.data) return
        this.data.udp_timeout = formatDuration(value, 'm', 1)
      },
    },
  },
}
</script>
