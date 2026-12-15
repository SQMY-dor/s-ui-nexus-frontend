<template>
  <v-card subtitle="ACME" class="sui-tls-subcard">
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-switch v-model="enabled" color="primary" :label="$t('enable')" hide-details />
      </v-col>
      <v-col v-if="enabled" cols="12" md="8">
        <v-text-field
          v-model="domains"
          :label="$t('rule.domain') + ' ' + $t('commaSeparated')"
          hide-details
        />
      </v-col>
    </v-row>
    <template v-if="enabled && acme">
      <v-row>
        <v-col v-if="optionDir" cols="12" sm="6" md="4">
          <v-text-field
            v-model="acme.data_directory"
            :label="$t('tls.acme.dataDir')"
            hide-details
          />
        </v-col>
        <v-col v-if="optionDefault" cols="12" sm="6" md="4">
          <v-combobox
            v-model="acme.default_server_name"
            :items="acme.domain"
            :label="$t('tls.acme.defaultDomain')"
            hide-details
          />
        </v-col>
        <v-col v-if="optionEmail" cols="12" sm="6" md="4">
          <v-text-field v-model="acme.email" :label="$t('email')" hide-details />
        </v-col>
      </v-row>
      <v-row v-if="optionChallenge">
        <v-col cols="12" sm="6" md="4">
          <v-switch
            v-model="acme.disable_http_challenge"
            color="primary"
            :label="$t('tls.acme.httpChallenge')"
            hide-details
          />
        </v-col>
        <v-col cols="12" sm="6" md="4">
          <v-switch
            v-model="acme.disable_tls_alpn_challenge"
            color="primary"
            :label="$t('tls.acme.tlsChallenge')"
            hide-details
          />
        </v-col>
      </v-row>
      <v-row v-if="optionPorts">
        <v-col cols="12" sm="6" md="4">
          <v-text-field
            v-model.number="acme.alternative_http_port"
            :label="$t('tls.acme.altHport')"
            type="number"
            min="1"
            max="65535"
            hide-details
          />
        </v-col>
        <v-col cols="12" sm="6" md="4">
          <v-text-field
            v-model.number="acme.alternative_tls_port"
            :label="$t('tls.acme.altTport')"
            type="number"
            min="1"
            max="65535"
            hide-details
          />
        </v-col>
      </v-row>
      <v-row v-if="optionProvider">
        <v-col cols="12" sm="6" md="4">
          <v-select
            v-model="caProvider"
            :items="providerList"
            :label="$t('tls.acme.caProvider')"
            hide-details
          />
        </v-col>
        <v-col v-if="caProvider === ''" cols="12" md="8">
          <v-text-field v-model="acme.provider" :label="$t('tls.acme.customCa')" hide-details />
        </v-col>
      </v-row>
      <v-row v-if="acme.external_account !== undefined">
        <v-col cols="12" sm="6" md="4">
          <v-text-field v-model="acme.external_account.key_id" label="Key ID" hide-details />
        </v-col>
        <v-col cols="12" sm="6" md="4">
          <v-text-field
            v-model="acme.external_account.mac_key"
            label="MAC Key"
            :type="showSecrets.mac_key ? 'text' : 'password'"
            hide-details
          >
            <template #append-inner>
              <v-btn
                type="button"
                :icon="showSecrets.mac_key ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
                variant="text"
                size="x-small"
                :aria-label="showSecrets.mac_key ? $t('ui.hidePassword') : $t('ui.showPassword')"
                :aria-pressed="Boolean(showSecrets.mac_key)"
                @click="toggleSecret('mac_key')"
              />
            </template>
          </v-text-field>
        </v-col>
      </v-row>
      <v-row v-if="acme.dns01_challenge !== undefined">
        <v-col cols="12" sm="6" md="4">
          <v-select
            v-model="acme.dns01_challenge.provider"
            :label="$t('tls.acme.dns01Provider')"
            :items="dnsProviderNames"
            hide-details
            @update:model-value="onDnsProviderChange"
          />
        </v-col>
        <v-col v-for="item in activeDnsParams" :key="item" cols="12" sm="6" md="4">
          <v-text-field
            v-model="acme.dns01_challenge[item]"
            :label="$t('tls.acme.dns01Params.' + item)"
            :type="isSecretParam(item) && !showSecrets[item] ? 'password' : 'text'"
            hide-details
          >
            <template v-if="isSecretParam(item)" #append-inner>
              <v-btn
                type="button"
                :icon="showSecrets[item] ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
                variant="text"
                size="x-small"
                :aria-label="showSecrets[item] ? $t('ui.hidePassword') : $t('ui.showPassword')"
                :aria-pressed="Boolean(showSecrets[item])"
                @click="toggleSecret(item)"
              />
            </template>
          </v-text-field>
        </v-col>
      </v-row>
      <v-card-actions>
        <v-spacer />
        <v-menu v-model="menu" :close-on-content-click="false" location="start">
          <template #activator="{ props: activatorProps }">
            <v-btn v-bind="activatorProps" type="button" variant="tonal">
              {{ $t('tls.acme.options') }}
            </v-btn>
          </template>
          <v-card>
            <v-list>
              <v-list-item>
                <v-switch
                  v-model="optionDir"
                  color="primary"
                  :label="$t('tls.acme.dataDir')"
                  hide-details
                />
              </v-list-item>
              <v-list-item>
                <v-switch
                  v-model="optionDefault"
                  color="primary"
                  :label="$t('tls.acme.defaultDomain')"
                  hide-details
                />
              </v-list-item>
              <v-list-item>
                <v-switch v-model="optionEmail" color="primary" :label="$t('email')" hide-details />
              </v-list-item>
              <v-list-item>
                <v-switch
                  v-model="optionChallenge"
                  color="primary"
                  :label="$t('tls.acme.disableChallenges')"
                  hide-details
                />
              </v-list-item>
              <v-list-item>
                <v-switch
                  v-model="optionPorts"
                  color="primary"
                  :label="$t('tls.acme.altPorts')"
                  hide-details
                />
              </v-list-item>
              <v-list-item>
                <v-switch
                  v-model="optionProvider"
                  color="primary"
                  :label="$t('tls.acme.caProvider')"
                  hide-details
                />
              </v-list-item>
              <v-list-item>
                <v-switch
                  v-model="optionExt"
                  color="primary"
                  :label="$t('tls.acme.extAcc')"
                  hide-details
                />
              </v-list-item>
              <v-list-item>
                <v-switch
                  v-model="optionDns01"
                  color="primary"
                  :label="$t('tls.acme.dns01')"
                  hide-details
                />
              </v-list-item>
            </v-list>
          </v-card>
        </v-menu>
      </v-card-actions>
    </template>
  </v-card>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { type acme as AcmeConfig, type iTls } from '@/types/tls'

const SECRET_DNS01_PARAMS = new Set([
  'api_token',
  'zone_token',
  'access_key_secret',
  'security_token',
  'password',
])

const providerList = [
  { title: "Let's Encrypt", value: 'letsencrypt' },
  { title: 'ZeroSSL', value: 'zerossl' },
  { title: 'Custom', value: '' },
] as const

const dnsProviders = [
  { provider: 'cloudflare', params: ['api_token', 'zone_token'] },
  {
    provider: 'alidns',
    params: ['access_key_id', 'access_key_secret', 'region_id', 'security_token'],
  },
  { provider: 'acmedns', params: ['username', 'password', 'subdomain', 'server_url'] },
] as const

const dnsProviderNames: string[] = dnsProviders.map((d) => d.provider)

const props = defineProps<{
  tls?: iTls
}>()

const menu = ref(false)
const showSecrets = reactive<Record<string, boolean>>({})

const isSecretParam = (param: string): boolean => SECRET_DNS01_PARAMS.has(param)

const toggleSecret = (key: string): void => {
  showSecrets[key] = !showSecrets[key]
}

const acme = computed<AcmeConfig | undefined>(() => props.tls?.acme)

const activeDnsParams = computed<readonly string[]>(() => {
  const provider = acme.value?.dns01_challenge?.provider
  return dnsProviders.find((d) => d.provider === provider)?.params ?? []
})

const onDnsProviderChange = (provider: string | null): void => {
  if (!acme.value || !provider) {
    return
  }
  acme.value.dns01_challenge = { provider }
}

const enabled = computed<boolean>({
  get: () => acme.value !== undefined,
  set: (v: boolean) => {
    if (!props.tls) {
      return
    }
    props.tls.acme = v ? { domain: [] } : undefined
  },
})

const domains = computed<string>({
  get: () => (acme.value?.domain ? acme.value.domain.join(',') : ''),
  set: (v: string) => {
    if (!acme.value) {
      return
    }
    if (!v.endsWith(',')) {
      acme.value.domain = v.length > 0 ? v.split(',') : []
    }
  },
})

const caProvider = computed<string>({
  get: () =>
    acme.value?.provider && ['letsencrypt', 'zerossl'].includes(acme.value.provider)
      ? acme.value.provider
      : '',
  set: (v: string) => {
    if (!acme.value) {
      return
    }
    acme.value.provider = ['letsencrypt', 'zerossl'].includes(v) ? v : 'https://'
  },
})

const optionDir = computed<boolean>({
  get: () => acme.value?.data_directory !== undefined,
  set: (v: boolean) => {
    if (!acme.value) {
      return
    }
    acme.value.data_directory = v ? '' : undefined
  },
})

const optionDefault = computed<boolean>({
  get: () => acme.value?.default_server_name !== undefined,
  set: (v: boolean) => {
    if (!acme.value) {
      return
    }
    acme.value.default_server_name = v ? (acme.value.domain?.[0] ?? '') : undefined
  },
})

const optionEmail = computed<boolean>({
  get: () => acme.value?.email !== undefined,
  set: (v: boolean) => {
    if (!acme.value) {
      return
    }
    acme.value.email = v ? '' : undefined
  },
})

const optionChallenge = computed<boolean>({
  get: () =>
    acme.value?.disable_http_challenge !== undefined ||
    acme.value?.disable_tls_alpn_challenge !== undefined,
  set: (v: boolean) => {
    if (!acme.value) {
      return
    }
    if (v) {
      acme.value.disable_http_challenge = false
      acme.value.disable_tls_alpn_challenge = false
    } else {
      delete acme.value.disable_http_challenge
      delete acme.value.disable_tls_alpn_challenge
    }
  },
})

const optionPorts = computed<boolean>({
  get: () =>
    acme.value?.alternative_http_port !== undefined ||
    acme.value?.alternative_tls_port !== undefined,
  set: (v: boolean) => {
    if (!acme.value) {
      return
    }
    if (v) {
      acme.value.alternative_http_port = 80
      acme.value.alternative_tls_port = 443
    } else {
      delete acme.value.alternative_http_port
      delete acme.value.alternative_tls_port
    }
  },
})

const optionProvider = computed<boolean>({
  get: () => acme.value?.provider !== undefined,
  set: (v: boolean) => {
    if (!acme.value) {
      return
    }
    acme.value.provider = v ? 'letsencrypt' : undefined
  },
})

const optionExt = computed<boolean>({
  get: () => acme.value?.external_account !== undefined,
  set: (v: boolean) => {
    if (!acme.value) {
      return
    }
    acme.value.external_account = v ? { key_id: '', mac_key: '' } : undefined
  },
})

const optionDns01 = computed<boolean>({
  get: () => acme.value?.dns01_challenge !== undefined,
  set: (v: boolean) => {
    if (!acme.value) {
      return
    }
    if (v) {
      acme.value.dns01_challenge = { provider: 'cloudflare' }
    } else {
      delete acme.value.dns01_challenge
    }
  },
})
</script>

<style scoped>
.sui-tls-subcard {
  background-color: inherit;
}
</style>
