<template>
  <Editor
    v-model="enableEditor"
    :data="settings.subClashExt"
    :visible="enableEditor"
    :title="$t('editor') + ' - ' + $t('setting.clashSub')"
    @close="enableEditor = false"
    @save="saveEditor"
  />
  <v-card>
    <v-row>
      <v-col v-if="optionMixed" cols="12" sm="6" md="3" lg="2">
        <v-text-field
          v-model.number="mixedPort"
          type="number"
          min="1"
          max="65535"
          :label="$t('setting.mixedPort')"
          hide-details
        />
      </v-col>
      <v-col v-if="optionMixed" cols="12" sm="6" md="3" lg="2">
        <v-switch
          v-model="allowLan"
          color="primary"
          :label="$t('types.ts.allowLanAccess')"
          hide-details
        />
      </v-col>
    </v-row>
    <v-row>
      <v-col v-if="optionExt" cols="12" sm="6" md="3" lg="2">
        <v-text-field
          v-model="externalController"
          :label="$t('basic.exp.extController')"
          hide-details
        />
      </v-col>
      <v-col v-if="optionLog" cols="12" sm="6" md="3" lg="2">
        <v-select
          v-model="logLevel"
          :items="['debug', 'info', 'warning', 'error']"
          :label="$t('basic.log.title') + ' - ' + $t('basic.log.level')"
          hide-details
        />
      </v-col>
    </v-row>
    <v-row>
      <v-col v-if="optionTun" cols="12" sm="6" md="3" lg="2">
        <v-switch v-model="tun" color="primary" :label="$t('setting.tun')" hide-details />
      </v-col>
      <v-col v-if="optionDns" cols="12" sm="6" md="3" lg="2">
        <v-switch v-model="dns" color="primary" :label="$t('pages.dns')" hide-details />
      </v-col>
    </v-row>
    <v-row v-if="optionRules">
      <v-col cols="12" sm="12" md="6" lg="4">
        <v-select
          v-model="rules"
          :items="rulesIP"
          chips
          closable-chips
          multiple
          hide-details
          :label="$t('pages.rules')"
        />
      </v-col>
    </v-row>
    <v-card-actions>
      <v-spacer />
      <v-btn type="button" variant="outlined" @click="openEditor">
        {{ $t('editor') }}
      </v-btn>
      <v-menu v-model="menu" :close-on-content-click="false" location="start">
        <template #activator="{ props: menuProps }">
          <v-btn v-bind="menuProps" type="button" variant="tonal">
            {{ $t('setting.jsonSubOptions') }}
          </v-btn>
        </template>
        <v-card>
          <v-list>
            <v-list-item>
              <v-switch
                v-model="optionMixed"
                color="primary"
                :label="$t('setting.mixedPort')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionTun"
                color="primary"
                :label="$t('setting.tun')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionExt"
                color="primary"
                :label="$t('basic.exp.extController')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionLog"
                color="primary"
                :label="$t('basic.log.title')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch v-model="optionDns" color="primary" :label="$t('pages.dns')" hide-details />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionRules"
                color="primary"
                :label="$t('pages.rules')"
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
import { push } from 'notivue'
import { computed, ref } from 'vue'
import yaml from 'yaml'
import { i18n } from '@/locales'
import Editor from './Editor.vue'
import { cloneDefault, isPlainObject } from './helpers'

interface ClashSettingsTarget {
  subClashExt?: string
}

const DEFAULT_CLASH_CONFIG = {
  'mixed-port': 7890,
  'allow-lan': false,
  mode: 'rule',
  'log-level': 'info',
  'external-controller': '127.0.0.1:9090',
  tun: {
    enable: true,
    stack: 'system',
    'auto-route': true,
    'auto-detect-interface': true,
    'dns-hijack': ['any:53'],
  },
  dns: {
    enable: true,
    ipv6: false,
    'enhanced-mode': 'fake-ip',
    'fake-ip-range': '198.18.0.1/16',
    'default-nameserver': ['8.8.8.8', '1.1.1.1'],
    nameserver: ['https://doh.pub/dns-query', 'https://1.0.0.1/dns-query'],
    fallback: ['tcp://9.9.9.9:53'],
    'fake-ip-filter': ['*.lan', 'localhost', '*.local'],
  },
  rules: ['GEOIP,Private,DIRECT', 'MATCH,Proxy'],
}

const props = defineProps<{
  settings: ClashSettingsTarget
}>()

const enableEditor = ref(false)
const menu = ref(false)

const rulesIP: ReadonlyArray<{ title: string; value: string }> = [
  { title: 'Private-Direct', value: 'GEOIP,Private,DIRECT' },
  { title: 'Private-Block', value: 'GEOIP,Private,REJECT' },
  { title: 'LAN-Direct', value: 'GEOIP,LAN,DIRECT' },
  { title: 'LAN-Block', value: 'GEOIP,LAN,REJECT' },
  { title: 'Ads-Direct', value: 'GEOIP,Ads,DIRECT' },
  { title: 'Ads-Block', value: 'GEOIP,Ads,REJECT' },
  { title: '🇨🇳 China-Direct', value: 'GEOIP,CN,DIRECT' },
  { title: '🇨🇳 China-Block', value: 'GEOIP,CN,REJECT' },
  { title: '🇮🇷 Iran-Direct', value: 'GEOIP,CATEGORY-IR,DIRECT' },
  { title: '🇮🇷 Iran-Block', value: 'GEOIP,CATEGORY-IR,REJECT' },
  { title: '🇻🇳 Vietnam-Direct', value: 'GEOIP,CATEGORY-VN,DIRECT' },
  { title: '🇻🇳 Vietnam-Block', value: 'GEOIP,CATEGORY-VN,REJECT' },
  { title: '🇯🇵 Japan-Direct', value: 'GEOIP,JP,DIRECT' },
  { title: '🇯🇵 Japan-Block', value: 'GEOIP,JP,REJECT' },
]

const metaJson = computed<Record<string, unknown>>({
  get: () => {
    try {
      const parsed: unknown = yaml.parse(props.settings.subClashExt ?? '')
      return isPlainObject(parsed) ? parsed : {}
    } catch {
      return {}
    }
  },
  set: (value: Record<string, unknown>) => {
    props.settings.subClashExt = Object.keys(value).length === 0 ? '' : yaml.stringify(value)
  },
})

const updateMetaJson = (data: unknown, key: string): void => {
  const nextMetaJson: Record<string, unknown> = { ...metaJson.value }
  if (data === null || data === undefined) {
    delete nextMetaJson[key]
  } else {
    nextMetaJson[key] = data
  }
  metaJson.value = nextMetaJson
}

const openEditor = (): void => {
  enableEditor.value = true
}

const saveEditor = (data: string): void => {
  const text = typeof data === 'string' ? data : ''
  if (text.trim().length > 0) {
    try {
      const result: unknown = yaml.parse(text)
      if (!isPlainObject(result)) {
        throw new Error('Expected YAML mapping')
      }
    } catch {
      push.error({
        message: i18n.global.t('failed') + ': ' + i18n.global.t('error.invalidData'),
        duration: 5000,
      })
      return
    }
  }
  props.settings.subClashExt = text
  enableEditor.value = false
}

const optionMixed = computed<boolean>({
  get: () => metaJson.value['mixed-port'] !== undefined,
  set: (value: boolean) => {
    updateMetaJson(value ? DEFAULT_CLASH_CONFIG['mixed-port'] : null, 'mixed-port')
    updateMetaJson(value ? DEFAULT_CLASH_CONFIG['allow-lan'] : null, 'allow-lan')
  },
})

const optionTun = computed<boolean>({
  get: () => metaJson.value.tun !== undefined,
  set: (value: boolean) => {
    updateMetaJson(value ? cloneDefault(DEFAULT_CLASH_CONFIG.tun) : null, 'tun')
  },
})

const optionExt = computed<boolean>({
  get: () => metaJson.value['external-controller'] !== undefined,
  set: (value: boolean) => {
    updateMetaJson(
      value ? DEFAULT_CLASH_CONFIG['external-controller'] : null,
      'external-controller',
    )
  },
})

const optionLog = computed<boolean>({
  get: () => metaJson.value['log-level'] !== undefined,
  set: (value: boolean) => {
    updateMetaJson(value ? DEFAULT_CLASH_CONFIG['log-level'] : null, 'log-level')
  },
})

const optionDns = computed<boolean>({
  get: () => metaJson.value.dns !== undefined,
  set: (value: boolean) => {
    updateMetaJson(value ? cloneDefault(DEFAULT_CLASH_CONFIG.dns) : null, 'dns')
  },
})

const optionRules = computed<boolean>({
  get: () => Array.isArray(metaJson.value.rules) && metaJson.value.rules.length > 0,
  set: (value: boolean) => {
    updateMetaJson(value ? cloneDefault(DEFAULT_CLASH_CONFIG.rules) : null, 'rules')
    updateMetaJson(value ? DEFAULT_CLASH_CONFIG.mode : null, 'mode')
  },
})

const mixedPort = computed<number>({
  get: () => {
    const raw = metaJson.value['mixed-port']
    return typeof raw === 'number' ? raw : 7890
  },
  set: (value: number) => {
    updateMetaJson(
      Number.isFinite(value) && value >= 1 && value <= 65535 ? Math.trunc(value) : 7890,
      'mixed-port',
    )
  },
})

const allowLan = computed<boolean>({
  get: () => Boolean(metaJson.value['allow-lan']),
  set: (value: boolean) => {
    updateMetaJson(value, 'allow-lan')
  },
})

const externalController = computed<string>({
  get: () => {
    const raw = metaJson.value['external-controller']
    return typeof raw === 'string' ? raw : ''
  },
  set: (value: string) => {
    updateMetaJson(value, 'external-controller')
  },
})

const logLevel = computed<string>({
  get: () => {
    const raw = metaJson.value['log-level']
    return typeof raw === 'string' ? raw : 'info'
  },
  set: (value: string) => {
    updateMetaJson(value, 'log-level')
  },
})

const dns = computed<boolean>({
  get: () => {
    const raw = metaJson.value.dns
    return isPlainObject(raw) ? Boolean(raw.enable) : false
  },
  set: (value: boolean) => {
    const base = isPlainObject(metaJson.value.dns)
      ? metaJson.value.dns
      : cloneDefault(DEFAULT_CLASH_CONFIG.dns)
    updateMetaJson({ ...base, enable: value }, 'dns')
  },
})

const tun = computed<boolean>({
  get: () => {
    const raw = metaJson.value.tun
    return isPlainObject(raw) ? Boolean(raw.enable) : false
  },
  set: (value: boolean) => {
    const base = isPlainObject(metaJson.value.tun)
      ? metaJson.value.tun
      : cloneDefault(DEFAULT_CLASH_CONFIG.tun)
    updateMetaJson({ ...base, enable: value }, 'tun')
  },
})

const rules = computed<string[]>({
  get: () =>
    Array.isArray(metaJson.value.rules)
      ? metaJson.value.rules
          .filter((item): item is string => typeof item === 'string')
          .filter((item) => item !== 'MATCH,Proxy')
      : [],
  set: (value: string[]) => {
    updateMetaJson([...value, 'MATCH,Proxy'], 'rules')
  },
})
</script>
