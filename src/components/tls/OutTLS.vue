<template>
  <v-card :subtitle="$t('objects.tls')">
    <v-row v-if="tlsOptional">
      <v-col cols="12" sm="6" md="4">
        <v-switch v-model="tlsEnable" color="primary" :label="$t('tls.enable')" hide-details />
      </v-col>
    </v-row>
    <template v-if="tls.enabled">
      <v-row>
        <v-col cols="12" sm="6" md="4">
          <v-switch
            v-model="disableSni"
            color="primary"
            :label="$t('tls.disableSni')"
            hide-details
          />
        </v-col>
        <v-col cols="12" sm="6" md="4">
          <v-switch v-model="insecure" color="primary" :label="$t('tls.insecure')" hide-details />
        </v-col>
      </v-row>
      <template v-if="optionCert">
        <v-row>
          <v-col cols="auto">
            <v-btn-toggle
              v-model="usePath"
              class="rounded-xl"
              density="compact"
              variant="outlined"
              mandatory
            >
              <v-btn type="button" @click="selectCertPath">{{ $t('tls.usePath') }}</v-btn>
              <v-btn type="button" @click="selectCertText">{{ $t('tls.useText') }}</v-btn>
            </v-btn-toggle>
          </v-col>
        </v-row>
        <v-row v-if="usePath === 0">
          <v-col cols="12" sm="6">
            <v-text-field v-model="tls.certificate_path" :label="$t('tls.certPath')" hide-details />
          </v-col>
        </v-row>
        <v-row v-else>
          <v-col cols="12" sm="6">
            <v-textarea v-model="tls.certificate" :label="$t('tls.cert')" hide-details />
          </v-col>
        </v-row>
      </template>
      <v-row>
        <v-col v-if="tls.server_name !== undefined" cols="12" sm="6" md="4">
          <v-text-field v-model="tls.server_name" label="SNI" hide-details />
        </v-col>
        <v-col v-if="tls.alpn" cols="12" sm="6" md="4">
          <v-select v-model="tls.alpn" label="ALPN" multiple :items="alpn" hide-details />
        </v-col>
      </v-row>
      <v-row>
        <v-col v-if="tls.min_version" cols="12" sm="6" md="4">
          <v-select
            v-model="tls.min_version"
            :label="$t('tls.minVer')"
            :items="tlsVersions"
            hide-details
          />
        </v-col>
        <v-col v-if="tls.max_version" cols="12" sm="6" md="4">
          <v-select
            v-model="tls.max_version"
            :label="$t('tls.maxVer')"
            :items="tlsVersions"
            hide-details
          />
        </v-col>
      </v-row>
      <v-row v-if="tls.cipher_suites !== undefined">
        <v-col cols="12" md="8">
          <v-select
            v-model="tls.cipher_suites"
            :label="$t('tls.cs')"
            multiple
            :items="cipherSuites"
            hide-details
          />
        </v-col>
      </v-row>
      <v-row v-if="tls.utls !== undefined">
        <v-col cols="12" md="6">
          <v-select
            v-model="tls.utls.fingerprint"
            label="Fingerprint"
            :items="fingerprints"
            hide-details
          />
        </v-col>
      </v-row>
      <v-row v-if="tls.reality !== undefined">
        <v-col cols="12" md="6">
          <v-text-field v-model="tls.reality.public_key" :label="$t('tls.pubKey')" hide-details />
        </v-col>
        <v-col cols="12" md="4">
          <v-text-field v-model="tls.reality.short_id" label="Short ID" hide-details />
        </v-col>
      </v-row>
      <template v-if="tls.ech !== undefined">
        <v-row>
          <v-col class="text-subtitle-2 text-medium-emphasis">ECH</v-col>
        </v-row>
        <v-row>
          <v-col cols="auto">
            <v-btn-toggle
              v-model="useEchPath"
              class="rounded-xl"
              density="compact"
              variant="outlined"
              mandatory
            >
              <v-btn type="button" @click="selectEchPath">{{ $t('tls.usePath') }}</v-btn>
              <v-btn type="button" @click="selectEchText">{{ $t('tls.useText') }}</v-btn>
            </v-btn-toggle>
          </v-col>
        </v-row>
        <v-row v-if="useEchPath === 0">
          <v-col cols="12" sm="6">
            <v-text-field v-model="tls.ech.config_path" :label="$t('tls.certPath')" hide-details />
          </v-col>
          <v-col cols="12" sm="6">
            <v-text-field
              v-model="tls.ech.query_server_name"
              :label="$t('tls.queryServerName')"
              placeholder="ech.example.com"
              hide-details
            />
          </v-col>
        </v-row>
        <v-row v-else>
          <v-col cols="12" sm="6">
            <v-textarea v-model="echConfigText" :label="$t('tls.cert')" hide-details />
          </v-col>
          <v-col cols="12" sm="6">
            <v-text-field
              v-model="tls.ech.query_server_name"
              :label="$t('tls.queryServerName')"
              placeholder="ech.example.com"
              hide-details
            />
          </v-col>
        </v-row>
      </template>
      <v-row v-if="tls.fragment !== undefined">
        <v-col cols="12" sm="6" md="4">
          <v-switch
            v-model="tls.fragment"
            color="primary"
            :label="$t('tls.fragment')"
            hide-details
          />
        </v-col>
        <v-col v-if="tls.fragment" cols="12" sm="6" md="4">
          <v-switch
            v-model="tls.record_fragment"
            color="primary"
            :label="$t('tls.recordFragment')"
            hide-details
          />
        </v-col>
        <v-col v-if="tls.fragment" cols="12" sm="6" md="4">
          <v-text-field
            v-model.number="fragmentFallbackDelay"
            :label="$t('tls.fragmentDelay')"
            type="number"
            min="0"
            :suffix="$t('date.ms')"
            hide-details
          />
        </v-col>
      </v-row>
    </template>
    <v-card-actions v-if="tls.enabled">
      <v-spacer />
      <v-menu v-model="menu" :close-on-content-click="false" location="start">
        <template #activator="{ props: activatorProps }">
          <v-btn v-bind="activatorProps" type="button" variant="tonal">
            {{ $t('tls.options') }}
          </v-btn>
        </template>
        <v-card>
          <v-list>
            <v-list-item>
              <v-switch v-model="optionCert" color="primary" :label="$t('tls.cert')" hide-details />
            </v-list-item>
            <v-list-item>
              <v-switch v-model="optionSNI" color="primary" label="SNI" hide-details />
            </v-list-item>
            <v-list-item>
              <v-switch v-model="optionALPN" color="primary" label="ALPN" hide-details />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionMinV"
                color="primary"
                :label="$t('tls.minVer')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionMaxV"
                color="primary"
                :label="$t('tls.maxVer')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch v-model="optionCS" color="primary" :label="$t('tls.cs')" hide-details />
            </v-list-item>
            <v-list-item>
              <v-switch v-model="optionFP" color="primary" label="UTLS" hide-details />
            </v-list-item>
            <v-list-item>
              <v-switch v-model="optionReality" color="primary" label="Reality" hide-details />
            </v-list-item>
            <v-list-item>
              <v-switch v-model="optionEch" color="primary" label="ECH" hide-details />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionFragment"
                color="primary"
                :label="$t('tls.fragment')"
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
import { defaultOutTls, type oTls } from '@/types/tls'
import { cloneDefault, formatDuration, parseDuration } from '../helpers'

interface OutTlsHost {
  type?: string
  tls?: oTls
}

const REQUIRED_TLS_TYPES = new Set([
  'hysteria',
  'hysteria2',
  'tuic',
  'shadowtls',
  'anytls',
  'naive',
])

const alpn = [
  { title: 'H3', value: 'h3' },
  { title: 'H2', value: 'h2' },
  { title: 'Http/1.1', value: 'http/1.1' },
] as const

const tlsVersions: string[] = ['1.0', '1.1', '1.2', '1.3']

const cipherSuites = [
  { title: 'RSA-AES128-CBC-SHA', value: 'TLS_RSA_WITH_AES_128_CBC_SHA' },
  { title: 'RSA-AES256-CBC-SHA', value: 'TLS_RSA_WITH_AES_256_CBC_SHA' },
  { title: 'RSA-AES128-GCM-SHA256', value: 'TLS_RSA_WITH_AES_128_GCM_SHA256' },
  { title: 'RSA-AES256-GCM-SHA384', value: 'TLS_RSA_WITH_AES_256_GCM_SHA384' },
  { title: 'AES128-GCM-SHA256', value: 'TLS_AES_128_GCM_SHA256' },
  { title: 'AES256-GCM-SHA384', value: 'TLS_AES_256_GCM_SHA384' },
  { title: 'CHACHA20-POLY1305-SHA256', value: 'TLS_CHACHA20_POLY1305_SHA256' },
  { title: 'ECDHE-ECDSA-AES128-CBC-SHA', value: 'TLS_ECDHE_ECDSA_WITH_AES_128_CBC_SHA' },
  { title: 'ECDHE-ECDSA-AES256-CBC-SHA', value: 'TLS_ECDHE_ECDSA_WITH_AES_256_CBC_SHA' },
  { title: 'ECDHE-RSA-AES128-CBC-SHA', value: 'TLS_ECDHE_RSA_WITH_AES_128_CBC_SHA' },
  { title: 'ECDHE-RSA-AES256-CBC-SHA', value: 'TLS_ECDHE_RSA_WITH_AES_256_CBC_SHA' },
  { title: 'ECDHE-ECDSA-AES128-GCM-SHA256', value: 'TLS_ECDHE_ECDSA_WITH_AES_128_GCM_SHA256' },
  { title: 'ECDHE-ECDSA-AES256-GCM-SHA384', value: 'TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384' },
  { title: 'ECDHE-RSA-AES128-GCM-SHA256', value: 'TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256' },
  { title: 'ECDHE-RSA-AES256-GCM-SHA384', value: 'TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384' },
  {
    title: 'ECDHE-ECDSA-CHACHA20-POLY1305-SHA256',
    value: 'TLS_ECDHE_ECDSA_WITH_CHACHA20_POLY1305_SHA256',
  },
  {
    title: 'ECDHE-RSA-CHACHA20-POLY1305-SHA256',
    value: 'TLS_ECDHE_RSA_WITH_CHACHA20_POLY1305_SHA256',
  },
] as const

const fingerprints = [
  { title: 'Chrome', value: 'chrome' },
  { title: 'Firefox', value: 'firefox' },
  { title: 'Microsoft Edge', value: 'edge' },
  { title: 'Apple Safari', value: 'safari' },
  { title: '360', value: '360' },
  { title: 'QQ', value: 'qq' },
  { title: 'Apple IOS', value: 'ios' },
  { title: 'Android', value: 'android' },
  { title: 'Random', value: 'random' },
  { title: 'Randomized', value: 'randomized' },
] as const

const props = defineProps<{
  outbound?: OutTlsHost
}>()

const menu = ref(false)
const usePath = ref<number>(props.outbound?.tls?.certificate ? 1 : 0)
const useEchPath = ref<number>(props.outbound?.tls?.ech?.config ? 1 : 0)

watch(
  () => props.outbound,
  (next) => {
    usePath.value = next?.tls?.certificate ? 1 : 0
    useEchPath.value = next?.tls?.ech?.config ? 1 : 0
  },
)

const tls = computed<oTls>(() => props.outbound?.tls ?? {})

const selectCertPath = (): void => {
  if (!props.outbound?.tls) {
    return
  }
  props.outbound.tls.certificate = undefined
  props.outbound.tls.certificate_path = ''
}

const selectCertText = (): void => {
  if (!props.outbound?.tls) {
    return
  }
  props.outbound.tls.certificate_path = undefined
  props.outbound.tls.certificate = ''
}

const selectEchPath = (): void => {
  if (props.outbound?.tls?.ech) {
    delete props.outbound.tls.ech.config
  }
}

const selectEchText = (): void => {
  if (props.outbound?.tls?.ech) {
    delete props.outbound.tls.ech.config_path
  }
}

const tlsEnable = computed<boolean>({
  get: () => {
    const raw = props.outbound?.tls
    return raw !== null &&
      raw !== undefined &&
      typeof raw === 'object' &&
      Object.hasOwn(raw, 'enabled')
      ? Boolean(raw.enabled)
      : false
  },
  set: (newValue: boolean) => {
    if (!props.outbound) {
      return
    }
    props.outbound.tls = newValue ? { enabled: true } : { enabled: false }
  },
})

const disableSni = computed<boolean>({
  get: () => tls.value.disable_sni ?? false,
  set: (newValue: boolean) => {
    if (!props.outbound?.tls) {
      return
    }
    props.outbound.tls.disable_sni = newValue ? true : undefined
  },
})

const insecure = computed<boolean>({
  get: () => tls.value.insecure ?? false,
  set: (newValue: boolean) => {
    if (!props.outbound?.tls) {
      return
    }
    props.outbound.tls.insecure = newValue ? true : undefined
  },
})

const tlsOptional = computed<boolean>(() => !REQUIRED_TLS_TYPES.has(props.outbound?.type ?? ''))

const echConfigText = computed<string>({
  get: () => (tls.value.ech?.config ? tls.value.ech.config.join('\n') : ''),
  set: (newValue: string) => {
    if (tls.value.ech) {
      tls.value.ech.config = newValue.trim().length > 0 ? newValue.split('\n') : undefined
    }
  },
})

const optionCert = computed<boolean>({
  get: () => tls.value.certificate !== undefined || tls.value.certificate_path !== undefined,
  set: (v: boolean) => {
    if (!props.outbound?.tls) {
      return
    }
    usePath.value = 0
    if (v) {
      props.outbound.tls.certificate_path = ''
    } else {
      delete props.outbound.tls.certificate_path
      delete props.outbound.tls.certificate
    }
  },
})

const optionSNI = computed<boolean>({
  get: () => tls.value.server_name !== undefined,
  set: (v: boolean) => {
    if (!props.outbound?.tls) {
      return
    }
    props.outbound.tls.server_name = v ? '' : undefined
  },
})

const optionALPN = computed<boolean>({
  get: () => tls.value.alpn !== undefined,
  set: (v: boolean) => {
    if (!props.outbound?.tls) {
      return
    }
    props.outbound.tls.alpn = v ? cloneDefault(defaultOutTls.alpn) : undefined
  },
})

const optionMinV = computed<boolean>({
  get: () => tls.value.min_version !== undefined,
  set: (v: boolean) => {
    if (!props.outbound?.tls) {
      return
    }
    props.outbound.tls.min_version = v ? defaultOutTls.min_version : undefined
  },
})

const optionMaxV = computed<boolean>({
  get: () => tls.value.max_version !== undefined,
  set: (v: boolean) => {
    if (!props.outbound?.tls) {
      return
    }
    props.outbound.tls.max_version = v ? defaultOutTls.max_version : undefined
  },
})

const optionCS = computed<boolean>({
  get: () => tls.value.cipher_suites !== undefined,
  set: (v: boolean) => {
    if (!props.outbound?.tls) {
      return
    }
    props.outbound.tls.cipher_suites = v ? cloneDefault(defaultOutTls.cipher_suites) : undefined
  },
})

const optionFP = computed<boolean>({
  get: () => tls.value.utls !== undefined,
  set: (v: boolean) => {
    if (!props.outbound?.tls) {
      return
    }
    props.outbound.tls.utls = v ? cloneDefault(defaultOutTls.utls) : undefined
  },
})

const optionReality = computed<boolean>({
  get: () => tls.value.reality !== undefined,
  set: (v: boolean) => {
    if (!props.outbound?.tls) {
      return
    }
    props.outbound.tls.reality = v ? cloneDefault(defaultOutTls.reality) : undefined
  },
})

const optionEch = computed<boolean>({
  get: () => tls.value.ech !== undefined,
  set: (v: boolean) => {
    if (!props.outbound?.tls) {
      return
    }
    useEchPath.value = 0
    props.outbound.tls.ech = v ? cloneDefault(defaultOutTls.ech) : undefined
  },
})

const optionFragment = computed<boolean>({
  get: () => tls.value.fragment !== undefined,
  set: (v: boolean) => {
    if (!props.outbound?.tls) {
      return
    }
    if (v) {
      props.outbound.tls.fragment = false
    } else {
      delete props.outbound.tls.fragment
      delete props.outbound.tls.fragment_fallback_delay
      delete props.outbound.tls.record_fragment
    }
  },
})

const fragmentFallbackDelay = computed<number>({
  get: () => parseDuration(tls.value.fragment_fallback_delay, 'ms', 500),
  set: (v: number) => {
    if (!props.outbound?.tls) {
      return
    }
    props.outbound.tls.fragment_fallback_delay = formatDuration(v, 'ms', 1)
  },
})
</script>
