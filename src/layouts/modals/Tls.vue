<template>
  <v-dialog
    transition="dialog-bottom-transition"
    width="100%"
    max-width="860"
    :persistent="loading"
    :model-value="isOpen"
    @update:model-value="onDialogUpdate"
  >
    <v-card class="sui-modal-card" :loading="loading">
      <div class="sui-modal-header">
        <div class="d-flex align-center ga-3 min-w-0">
          <v-avatar color="primary" variant="tonal" size="34" rounded="md" class="flex-shrink-0">
            <v-icon icon="mdi-shield-lock-outline" size="18" aria-hidden="true" />
          </v-avatar>
          <div class="text-subtitle-1 font-weight-semibold text-truncate">
            {{ $t('actions.' + title) + ' ' + $t('objects.tls') }}
          </div>
        </div>
        <div class="d-flex align-center ga-2 flex-shrink-0">
          <JsonObjectEditor v-model="tlsData" />
          <v-btn
            type="button"
            icon="mdi-close"
            variant="text"
            size="small"
            :disabled="loading"
            :aria-label="$t('actions.close')"
            @click="closeModal"
          />
        </div>
      </div>

      <v-divider />

      <div class="sui-modal-body">
        <div class="sui-section-header">
          <span>{{ $t('objects.tls') }}</span>
          <v-menu v-model="menu" :close-on-content-click="false" location="bottom end">
            <template #activator="{ props: menuProps }">
              <v-btn
                v-bind="menuProps"
                type="button"
                size="small"
                variant="tonal"
                prepend-icon="mdi-tune"
              >
                {{ $t('tls.options') }}
              </v-btn>
            </template>
            <v-card min-width="240">
              <v-list density="compact">
                <template v-if="tlsType === 0">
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
                    <v-switch
                      v-model="optionCS"
                      color="primary"
                      :label="$t('tls.cs')"
                      hide-details
                    />
                  </v-list-item>
                  <v-list-item>
                    <v-switch v-model="optionFP" color="primary" label="UTLS" hide-details />
                  </v-list-item>
                  <v-list-item>
                    <v-switch
                      v-model="optionStore"
                      color="primary"
                      :label="$t('tls.store')"
                      hide-details
                    />
                  </v-list-item>
                  <v-list-item>
                    <v-switch
                      v-model="optionKtls"
                      color="primary"
                      :label="$t('tls.ktls')"
                      hide-details
                    />
                  </v-list-item>
                </template>
                <template v-else>
                  <v-list-item>
                    <v-switch
                      v-model="optionTime"
                      color="primary"
                      label="Max Time Difference"
                      hide-details
                    />
                  </v-list-item>
                </template>
              </v-list>
            </v-card>
          </v-menu>
        </div>

        <v-row align="center">
          <v-col cols="12" sm="6" md="5">
            <v-text-field v-model="tlsData.name" :label="$t('client.name')" hide-details />
          </v-col>
          <v-col cols="12" sm="6" md="7" class="d-flex justify-sm-end">
            <v-btn-toggle
              v-model="tlsType"
              color="primary"
              density="compact"
              variant="outlined"
              rounded="md"
              divided
              mandatory
              @update:model-value="changeTlsType"
            >
              <v-btn type="button" size="small">TLS</v-btn>
              <v-btn type="button" size="small">Reality</v-btn>
            </v-btn-toggle>
          </v-col>
        </v-row>

        <v-row
          v-if="
            inTls.server_name !== undefined ||
            (tlsType === 0 &&
              (inTls.min_version ||
                inTls.max_version ||
                inTls.alpn ||
                inTls.cipher_suites !== undefined))
          "
          class="mt-2"
        >
          <v-col v-if="inTls.server_name !== undefined" cols="12" sm="6" md="4">
            <v-text-field
              v-model="inTls.server_name"
              dir="ltr"
              class="sui-mono"
              label="SNI"
              hide-details
            />
          </v-col>
          <template v-if="tlsType === 0">
            <v-col v-if="inTls.min_version" cols="12" sm="6" md="4">
              <v-select
                v-model="inTls.min_version"
                hide-details
                :label="$t('tls.minVer')"
                :items="tlsVersions"
              />
            </v-col>
            <v-col v-if="inTls.max_version" cols="12" sm="6" md="4">
              <v-select
                v-model="inTls.max_version"
                hide-details
                :label="$t('tls.maxVer')"
                :items="tlsVersions"
              />
            </v-col>
            <v-col v-if="inTls.alpn" cols="12" sm="6" md="4">
              <v-select v-model="inTls.alpn" hide-details label="ALPN" multiple :items="alpn" />
            </v-col>
            <v-col v-if="inTls.cipher_suites !== undefined" cols="12" md="8">
              <v-select
                v-model="inTls.cipher_suites"
                hide-details
                :label="$t('tls.cs')"
                multiple
                :items="cipherSuites"
              />
            </v-col>
          </template>
        </v-row>

        <template v-if="tlsType === 0">
          <div class="sui-sub-panel mt-4">
            <div class="d-flex align-center justify-space-between flex-wrap ga-2 mb-3">
              <v-btn-toggle
                v-model="usePath"
                color="primary"
                density="compact"
                variant="outlined"
                rounded="md"
                divided
                mandatory
              >
                <v-btn type="button" size="small" @click="selectUsePath">
                  {{ $t('tls.usePath') }}
                </v-btn>
                <v-btn type="button" size="small" @click="selectUseText">
                  {{ $t('tls.useText') }}
                </v-btn>
              </v-btn-toggle>

              <v-btn
                type="button"
                variant="tonal"
                color="primary"
                size="small"
                prepend-icon="mdi-key-star"
                :loading="loading"
                @click="genSelfSigned"
              >
                {{ $t('actions.generate') }}
              </v-btn>
            </div>

            <v-row v-if="usePath === 0">
              <v-col cols="12" sm="6">
                <v-text-field
                  v-model="inTls.certificate_path"
                  dir="ltr"
                  class="sui-mono"
                  :label="$t('tls.certPath')"
                  hide-details
                />
              </v-col>
              <v-col cols="12" sm="6">
                <v-text-field
                  v-model="inTls.key_path"
                  dir="ltr"
                  class="sui-mono"
                  :label="$t('tls.keyPath')"
                  hide-details
                />
              </v-col>
            </v-row>
            <v-row v-else>
              <v-col cols="12">
                <v-textarea
                  v-model="certText"
                  dir="ltr"
                  class="sui-mono"
                  :label="$t('tls.cert')"
                  rows="4"
                  hide-details
                />
              </v-col>
              <v-col cols="12">
                <v-textarea
                  v-model="keyText"
                  dir="ltr"
                  class="sui-mono"
                  :label="$t('tls.key')"
                  rows="4"
                  hide-details
                />
              </v-col>
            </v-row>

            <v-row class="mt-2">
              <v-col cols="12" sm="6" md="4">
                <v-switch
                  v-model="disableSni"
                  color="primary"
                  :label="$t('tls.disableSni')"
                  hide-details
                />
              </v-col>
              <v-col cols="12" sm="6" md="4">
                <v-switch
                  v-model="insecure"
                  color="primary"
                  :label="$t('tls.insecure')"
                  hide-details
                />
              </v-col>
            </v-row>
          </div>
        </template>

        <template v-if="outTls.reality && inTls.reality">
          <div class="sui-sub-panel mt-4">
            <div class="sui-section-header">
              <span>Reality</span>
              <v-btn
                type="button"
                variant="tonal"
                color="primary"
                size="small"
                prepend-icon="mdi-key-star"
                :loading="loading"
                @click="genRealityKey"
              >
                {{ $t('actions.generate') }}
              </v-btn>
            </div>

            <v-row>
              <v-col cols="12" sm="6" md="5">
                <v-text-field
                  v-model="inTls.reality.handshake.server"
                  dir="ltr"
                  class="sui-mono"
                  :label="$t('types.shdwTls.hs')"
                  hide-details
                />
              </v-col>
              <v-col cols="12" sm="6" md="3">
                <v-text-field
                  v-model="serverPort"
                  :label="$t('out.port')"
                  type="number"
                  min="0"
                  hide-details
                />
              </v-col>
              <v-col v-if="optionTime" cols="12" sm="6" md="4">
                <v-text-field
                  v-model="maxTime"
                  label="Max Time Difference"
                  type="number"
                  min="1"
                  :suffix="$t('date.m')"
                  hide-details
                />
              </v-col>
            </v-row>

            <v-row class="mt-2">
              <v-col cols="12">
                <v-text-field
                  v-model="inTls.reality.private_key"
                  dir="ltr"
                  class="sui-mono"
                  :type="showRealityKey ? 'text' : 'password'"
                  :label="$t('tls.privKey')"
                  hide-details
                >
                  <template #append-inner>
                    <v-btn
                      type="button"
                      :icon="showRealityKey ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
                      variant="text"
                      width="28"
                      height="28"
                      :aria-label="showRealityKey ? $t('ui.hidePassword') : $t('ui.showPassword')"
                      @click="showRealityKey = !showRealityKey"
                    />
                  </template>
                </v-text-field>
              </v-col>
              <v-col cols="12">
                <v-text-field
                  v-model="outTls.reality.public_key"
                  dir="ltr"
                  class="sui-mono"
                  :label="$t('tls.pubKey')"
                  hide-details
                />
              </v-col>
              <v-col cols="12">
                <v-text-field
                  v-model="shortId"
                  dir="ltr"
                  class="sui-mono"
                  label="Short IDs"
                  hide-details
                >
                  <template #append>
                    <v-btn
                      type="button"
                      icon="mdi-refresh"
                      variant="tonal"
                      size="small"
                      :aria-label="$t('actions.generate')"
                      @click="randomSID"
                    />
                  </template>
                </v-text-field>
              </v-col>
            </v-row>
          </div>
        </template>

        <v-row v-if="optionStore || optionKtls || outTls.utls !== undefined" class="mt-3">
          <v-col v-if="optionStore" cols="12" sm="6" md="4">
            <v-select
              v-model="inTls.store"
              hide-details
              :label="$t('tls.store')"
              :items="storeItems"
            />
          </v-col>
          <v-col v-if="outTls.utls !== undefined" cols="12" sm="6" md="4">
            <v-select
              v-model="outTls.utls.fingerprint"
              hide-details
              label="Fingerprint"
              :items="fingerprints"
            />
          </v-col>
          <template v-if="optionKtls">
            <v-col cols="12" sm="6" md="2" class="d-flex align-center">
              <v-switch
                v-model="inTls.kernel_tx"
                color="primary"
                :label="$t('tls.kernelTx')"
                hide-details
              />
            </v-col>
            <v-col cols="12" sm="6" md="2" class="d-flex align-center">
              <v-switch
                v-model="inTls.kernel_rx"
                color="primary"
                :label="$t('tls.kernelRx')"
                hide-details
              />
            </v-col>
          </template>
        </v-row>

        <div class="d-flex flex-column ga-3 mt-4">
          <AcmeVue :tls="inTls" />
          <EchVue :i-tls="inTls" :o-tls="outTls" />
        </div>
      </div>

      <v-divider />

      <div class="sui-modal-actions">
        <v-btn type="button" variant="text" :disabled="loading" @click="closeModal">
          {{ $t('actions.close') }}
        </v-btn>
        <v-btn
          type="button"
          color="primary"
          variant="flat"
          :loading="loading"
          :disabled="loading"
          @click="saveChanges"
        >
          {{ $t('actions.save') }}
        </v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { push } from 'notivue'
import { computed, ref, watch } from 'vue'
import AcmeVue from '@/components/tls/Acme.vue'
import EchVue from '@/components/tls/Ech.vue'
import { i18n } from '@/locales'
import { HttpUtils } from '@/plugins/httputil'
import { RandomUtil } from '@/plugins/randomUtil'
import { defaultInTls, defaultOutTls, type iTls, type oTls, type tls } from '@/types/tls'
import { clonePlain, parseRealityKeypair, parseTlsPemOutput } from './modalUtils'

interface Props {
  modelValue?: boolean
  visible?: boolean
  data?: string
  id?: number
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: undefined,
  visible: false,
  data: '',
  id: 0,
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  close: []
  save: [data: tls]
}>()

const alpn = [
  { title: 'H3', value: 'h3' },
  { title: 'H2', value: 'h2' },
  { title: 'Http/1.1', value: 'http/1.1' },
]

const tlsVersions = ['1.0', '1.1', '1.2', '1.3']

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
]

const storeItems = [
  { title: 'Mozilla', value: 'mozilla' },
  { title: 'Chrome', value: 'chrome' },
]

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
]

const createEmptyTls = (): tls => ({ id: 0, name: '', server: { enabled: true }, client: {} })

const tlsData = ref<tls>(createEmptyTls())
const title = ref<'add' | 'edit'>('add')
const loading = ref(false)
const menu = ref(false)
const showRealityKey = ref(false)
const tlsType = ref(0)
const usePath = ref(0)

const isOpen = computed<boolean>(() => props.modelValue ?? props.visible)
const inTls = computed<iTls>(() => tlsData.value.server)
const outTls = computed<oTls>(() => tlsData.value.client)

const certText = computed<string>({
  get: (): string => (inTls.value.certificate ? inTls.value.certificate.join('\n') : ''),
  set: (v: string): void => {
    inTls.value.certificate = v.split('\n')
  },
})

const keyText = computed<string>({
  get: (): string => (inTls.value.key ? inTls.value.key.join('\n') : ''),
  set: (v: string): void => {
    inTls.value.key = v.split('\n')
  },
})

const disableSni = computed<boolean>({
  get: (): boolean => outTls.value.disable_sni ?? false,
  set: (v: boolean): void => {
    tlsData.value.client.disable_sni = v ? true : undefined
  },
})

const insecure = computed<boolean>({
  get: (): boolean => outTls.value.insecure ?? false,
  set: (v: boolean): void => {
    tlsData.value.client.insecure = v ? true : undefined
  },
})

const serverPort = computed<number>({
  get: (): number =>
    inTls.value.reality?.handshake?.server_port ? inTls.value.reality.handshake.server_port : 443,
  set: (v: string | number): void => {
    if (inTls.value.reality) {
      if (!inTls.value.reality.handshake) {
        inTls.value.reality.handshake = { server: '', server_port: 443 }
      }
      const parsed = Number.parseInt(String(v), 10)
      inTls.value.reality.handshake.server_port =
        Number.isInteger(parsed) && parsed > 0 && parsed <= 65535 ? parsed : 443
    }
  },
})

const shortId = computed<string | undefined>({
  get: (): string | undefined =>
    inTls.value.reality?.short_id ? inTls.value.reality.short_id.join(',') : undefined,
  set: (v: string | undefined): void => {
    if (inTls.value.reality) {
      const value = v ?? ''
      inTls.value.reality.short_id = value.length > 0 ? value.split(',') : []
    }
  },
})

const maxTime = computed<number>({
  get: (): number => {
    const parsed = inTls.value.reality?.max_time_difference
      ? Number.parseInt(String(inTls.value.reality.max_time_difference).replace('m', ''), 10)
      : 1
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 1
  },
  set: (v: string | number): void => {
    if (inTls.value.reality) {
      const parsed = Number.parseInt(String(v), 10)
      inTls.value.reality.max_time_difference =
        Number.isFinite(parsed) && parsed > 0 ? `${parsed}m` : '1m'
    }
  },
})

const optionSNI = computed<boolean>({
  get: (): boolean => inTls.value.server_name !== undefined,
  set: (v: boolean): void => {
    inTls.value.server_name = v ? '' : undefined
  },
})

const optionALPN = computed<boolean>({
  get: (): boolean => inTls.value.alpn !== undefined,
  set: (v: boolean): void => {
    inTls.value.alpn = v ? structuredClone(defaultInTls.alpn) : undefined
  },
})

const optionMinV = computed<boolean>({
  get: (): boolean => inTls.value.min_version !== undefined,
  set: (v: boolean): void => {
    inTls.value.min_version = v ? defaultInTls.min_version : undefined
  },
})

const optionMaxV = computed<boolean>({
  get: (): boolean => inTls.value.max_version !== undefined,
  set: (v: boolean): void => {
    inTls.value.max_version = v ? defaultInTls.max_version : undefined
  },
})

const optionCS = computed<boolean>({
  get: (): boolean => inTls.value.cipher_suites !== undefined,
  set: (v: boolean): void => {
    inTls.value.cipher_suites = v ? structuredClone(defaultInTls.cipher_suites) : undefined
  },
})

const optionFP = computed<boolean>({
  get: (): boolean => outTls.value.utls !== undefined,
  set: (v: boolean): void => {
    outTls.value.utls = v ? structuredClone(defaultOutTls.utls) : undefined
  },
})

const optionStore = computed<boolean>({
  get: (): boolean => inTls.value.store !== undefined,
  set: (v: boolean): void => {
    inTls.value.store = v ? 'mozilla' : undefined
  },
})

const optionKtls = computed<boolean>({
  get: (): boolean => inTls.value.kernel_tx !== undefined || inTls.value.kernel_rx !== undefined,
  set: (v: boolean): void => {
    if (v) {
      inTls.value.kernel_tx = false
      inTls.value.kernel_rx = false
    } else {
      delete inTls.value.kernel_tx
      delete inTls.value.kernel_rx
    }
  },
})

const optionTime = computed<boolean>({
  get: (): boolean => inTls.value.reality?.max_time_difference !== undefined,
  set: (v: boolean): void => {
    if (inTls.value.reality) {
      inTls.value.reality.max_time_difference = v ? '1m' : undefined
    }
  },
})

const selectUsePath = (): void => {
  inTls.value.key = undefined
  inTls.value.certificate = undefined
}

const selectUseText = (): void => {
  inTls.value.key_path = undefined
  inTls.value.certificate_path = undefined
}

const updateData = (id: number): void => {
  showRealityKey.value = false
  if (id > 0) {
    const parsed: tls = props.data
      ? (JSON.parse(props.data) as tls)
      : { id, name: '', server: { enabled: true }, client: {} }
    tlsData.value = parsed
    if (tlsData.value.server === null || tlsData.value.server === undefined) {
      tlsData.value.server = { enabled: true }
    }
    if (tlsData.value.client === null || tlsData.value.client === undefined) {
      tlsData.value.client = {}
    }
    tlsType.value = parsed.server?.reality === undefined ? 0 : 1
    usePath.value =
      parsed.server?.key === undefined && parsed.server?.certificate === undefined ? 0 : 1
    title.value = 'edit'
  } else {
    tlsData.value = createEmptyTls()
    tlsType.value = 0
    usePath.value = 0
    title.value = 'add'
  }
}

const changeTlsType = (): void => {
  showRealityKey.value = false
  if (tlsType.value) {
    tlsData.value.server = {
      enabled: true,
      reality: {
        enabled: true,
        handshake: { server: '', server_port: 443 },
        private_key: '',
        short_id: RandomUtil.randomShortId(),
      },
      server_name: '',
    }
    tlsData.value.client = {
      reality: { enabled: true, public_key: '', short_id: '' },
      utls: structuredClone(defaultOutTls.utls),
    }
  } else {
    tlsData.value.server = { enabled: true }
    tlsData.value.client = {}
  }
}

const closeModal = (): void => {
  if (loading.value) {
    return
  }
  updateData(0)
  emit('update:modelValue', false)
  emit('close')
}

const onDialogUpdate = (value: boolean): void => {
  if (!value) {
    closeModal()
  } else {
    emit('update:modelValue', true)
  }
}

const saveChanges = (): void => {
  if (loading.value) {
    return
  }
  emit('save', clonePlain(tlsData.value))
}

const genSelfSigned = async (): Promise<void> => {
  if (loading.value) {
    return
  }
  loading.value = true
  try {
    const msg = await HttpUtils.post('api/keypairs', {
      k: 'tls',
      o: inTls.value.server_name || '',
    })
    const { privateKey, certificate } = msg.success
      ? parseTlsPemOutput(msg.obj)
      : { privateKey: [], certificate: [] }
    if (msg.success && privateKey.length > 0 && certificate.length > 0) {
      inTls.value.key_path = undefined
      inTls.value.certificate_path = undefined
      usePath.value = 1
      inTls.value.key = privateKey
      inTls.value.certificate = certificate
    } else if (msg.success || !msg.msg) {
      const detail = Array.isArray(msg.obj)
        ? msg.obj.join(' ').trim()
        : String(msg.obj ?? '').trim()
      push.error({
        title: i18n.global.t('failed'),
        message: detail || i18n.global.t('failed'),
      })
    }
  } finally {
    loading.value = false
  }
}

const genRealityKey = async (): Promise<void> => {
  if (loading.value) {
    return
  }
  loading.value = true
  try {
    const msg = await HttpUtils.post('api/keypairs', { k: 'reality' })
    const { privateKey, publicKey } = msg.success
      ? parseRealityKeypair(msg.obj)
      : { privateKey: '', publicKey: '' }
    if (msg.success && privateKey && publicKey && inTls.value.reality && outTls.value.reality) {
      inTls.value.reality.private_key = privateKey
      outTls.value.reality.public_key = publicKey
    } else if (msg.success || !msg.msg) {
      const detail = Array.isArray(msg.obj)
        ? msg.obj.join(' ').trim()
        : String(msg.obj ?? '').trim()
      push.error({
        title: i18n.global.t('failed'),
        message: detail || i18n.global.t('failed'),
      })
    }
  } finally {
    loading.value = false
  }
}

const randomSID = (): void => {
  shortId.value = RandomUtil.randomShortId().join(',')
}

watch(isOpen, (open) => {
  if (open) {
    updateData(props.id)
  } else {
    showRealityKey.value = false
    tlsData.value = createEmptyTls()
  }
})
</script>

<style scoped>
.sui-sub-panel {
  padding-block: 12px;
  padding-inline: 14px;
  border-radius: var(--sui-radius-md);
  border: 1px solid var(--sui-hairline);
  background-color: rgb(var(--v-theme-surface-light));
}
</style>
