<template>
  <Editor
    v-model="enableEditor"
    :data="settings.subJsonExt"
    :visible="enableEditor"
    :title="$t('editor') + ' - ' + $t('setting.jsonSub')"
    @close="enableEditor = false"
    @save="saveEditor"
  />
  <v-card>
    <v-row>
      <v-col cols="12" sm="6" md="3">
        <v-select
          v-model="ruleToDirect"
          :items="geoList"
          :label="$t('setting.toDirect')"
          multiple
          chips
          hide-details
        />
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <v-select
          v-model="ruleToBlock"
          :items="geoList"
          :label="$t('setting.toBlock')"
          multiple
          chips
          hide-details
        />
      </v-col>
    </v-row>
    <v-row v-if="enableLog && subJsonExt.log">
      <v-col cols="12" sm="6" md="3" lg="2">
        <v-select
          v-model="subJsonExt.log.level"
          hide-details
          :label="$t('basic.log.level')"
          :items="levels"
        />
      </v-col>
      <v-col cols="12" sm="6" md="3" lg="2">
        <v-switch
          v-model="subJsonExt.log.timestamp"
          color="primary"
          :label="$t('setting.timestamp')"
          hide-details
        />
      </v-col>
    </v-row>
    <v-row v-if="enableDns && subJsonExt.dns">
      <v-col cols="12" sm="6" md="3" lg="2">
        <v-select
          v-model="subJsonExt.dns.final"
          hide-details
          :label="$t('dns.final')"
          :items="dnsTags"
        />
      </v-col>
      <v-col cols="12" sm="6" md="3" lg="2">
        <SimpleDNS :data="proxyDns" :label="$t('setting.globalDns')" />
      </v-col>
      <v-col cols="12" sm="6" md="3" lg="2">
        <SimpleDNS :data="directDns" :label="$t('setting.directDns')" />
      </v-col>
    </v-row>
    <v-row v-if="enableDns && subJsonExt.dns">
      <v-col cols="12" sm="6" md="3" lg="2">
        <v-select
          v-model="subJsonExt.default_domain_resolver"
          hide-details
          :label="$t('basic.routing.defaultDns')"
          :items="dnsTags"
          clearable
          @click:clear="delete subJsonExt.default_domain_resolver"
        />
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <v-select
          v-model="dnsToDirect"
          :items="geositeList"
          :label="$t('setting.toDirectDns')"
          multiple
          chips
          hide-details
        />
      </v-col>
    </v-row>
    <template v-if="enableInb && primaryInbound">
      <v-row>
        <v-col cols="12" sm="6" md="3">
          <v-combobox
            v-model="primaryInbound.address"
            :items="defaultInbAddresses"
            chips
            multiple
            hide-details
            :label="$t('in.addr')"
          />
        </v-col>
        <v-col cols="12" sm="6" md="3" lg="2">
          <v-text-field
            v-model.number="primaryInbound.mtu"
            type="number"
            hide-details
            label="MTU"
          />
        </v-col>
      </v-row>
      <v-row>
        <v-col cols="12" sm="6" md="3">
          <v-combobox
            v-model="primaryInbound.exclude_package"
            :items="['ir.mci.ecareapp', 'com.myirancell']"
            chips
            multiple
            hide-details
            :label="$t('setting.excludePkg')"
          />
        </v-col>
        <v-col cols="12" sm="6" md="3" lg="2">
          <v-switch
            v-model="platformProxy"
            hide-details
            color="primary"
            label="Platform HTTP proxy"
          />
        </v-col>
      </v-row>
    </template>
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
                v-model="enableLog"
                color="primary"
                :label="$t('basic.log.title')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch v-model="enableDns" color="primary" label="DNS" hide-details />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="enableInb"
                color="primary"
                :label="$t('objects.inbound')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch v-model="enableExp" color="primary" label="Experimental" hide-details />
            </v-list-item>
          </v-list>
        </v-card>
      </v-menu>
    </v-card-actions>
  </v-card>
</template>

<script setup lang="ts">
import { push } from 'notivue'
import { computed, onMounted, ref, watch } from 'vue'
import { i18n } from '@/locales'
import Editor from './Editor.vue'
import { cloneDefault, parsePlainObjectJson } from './helpers'
import SimpleDNS from './SimpleDNS.vue'

interface SubJsonSettingsTarget {
  subJsonExt?: string
}

interface SubJsonLog {
  level?: string
  timestamp?: boolean
}

interface SubJsonDnsServer {
  tag?: string
  type?: string
  server?: string
  server_port?: number
  detour?: string
  domain_resolver?: string
  [key: string]: unknown
}

interface SubJsonDnsRule {
  clash_mode?: string
  source_ip_cidr?: string[]
  action?: string
  server?: string
  rule_set?: string[]
  [key: string]: unknown
}

interface SubJsonDns {
  servers?: SubJsonDnsServer[]
  rules?: SubJsonDnsRule[]
  final?: string
  strategy?: string
  [key: string]: unknown
}

interface SubJsonInbound {
  type?: string
  address?: string[]
  mtu?: number
  exclude_package?: string[]
  platform?: {
    http_proxy?: {
      enabled: boolean
      server: string
      server_port: number
    }
  }
  [key: string]: unknown
}

interface SubJsonRouteRule {
  protocol?: string
  action?: string
  outbound?: string
  rule_set?: string[]
  [key: string]: unknown
}

interface SubJsonRuleSet {
  tag: string
  type: string
  format: string
  url: string
  download_detour: string
}

interface SubJsonConfig {
  log?: SubJsonLog
  dns?: SubJsonDns
  inbounds?: SubJsonInbound[]
  experimental?: Record<string, unknown>
  rules?: SubJsonRouteRule[]
  rule_set?: SubJsonRuleSet[]
  default_domain_resolver?: string
  [key: string]: unknown
}

const DEFAULT_LOG: SubJsonLog = {
  level: 'info',
  timestamp: true,
}

const DEFAULT_INB_ADDRESSES: readonly string[] = ['172.19.0.1/30', 'fdfe:dcba:9876::1/126']

const DEFAULT_INB: SubJsonInbound[] = [
  {
    type: 'tun',
    address: [...DEFAULT_INB_ADDRESSES],
    mtu: 9000,
    auto_route: true,
    strict_route: false,
    endpoint_independent_nat: false,
    stack: 'mixed',
    exclude_package: [],
    platform: {
      http_proxy: {
        enabled: true,
        server: '127.0.0.1',
        server_port: 2080,
      },
    },
  },
  {
    type: 'mixed',
    listen: '127.0.0.1',
    listen_port: 2080,
    users: [],
  },
]

const DEFAULT_EXP: Record<string, unknown> = {
  clash_api: {
    external_controller: '127.0.0.1:9090',
    external_ui: 'ui',
    secret: '',
    external_ui_download_url:
      'https://mirror.ghproxy.com/https://github.com/MetaCubeX/Yacd-meta/archive/gh-pages.zip',
    external_ui_download_detour: 'direct',
    default_mode: 'rule',
  },
  cache_file: {
    enabled: true,
    store_fakeip: false,
  },
}

const DEFAULT_DNS_SERVERS: SubJsonDnsServer[] = [
  {
    type: 'tcp',
    tag: 'proxy-dns',
    server: '8.8.8.8',
    server_port: 53,
    detour: 'proxy',
    domain_resolver: 'local-dns',
  },
  {
    tag: 'direct-dns',
    type: 'local',
  },
  {
    tag: 'local-dns',
    type: 'local',
  },
]

const DEFAULT_DNS: SubJsonDns = {
  servers: DEFAULT_DNS_SERVERS,
  rules: [
    {
      clash_mode: 'Global',
      source_ip_cidr: ['172.19.0.0/30', 'fdfe:dcba:9876::1/126'],
      action: 'route',
      server: 'proxy-dns',
    },
    {
      clash_mode: 'Direct',
      action: 'route',
      server: 'direct-dns',
    },
    {
      source_ip_cidr: ['172.19.0.0/30', 'fdfe:dcba:9876::1/126'],
      action: 'route',
      server: 'proxy-dns',
    },
  ],
  final: 'local-dns',
  strategy: 'prefer_ipv4',
}

const DEFAULT_GEO: SubJsonRuleSet[] = [
  {
    tag: 'geosite-ads',
    type: 'remote',
    format: 'binary',
    url: 'https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@sing/geo/geosite/category-ads-all.srs',
    download_detour: 'direct',
  },
  {
    tag: 'geosite-private',
    type: 'remote',
    format: 'binary',
    url: 'https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@sing/geo/geosite/private.srs',
    download_detour: 'direct',
  },
  {
    tag: 'geosite-ir',
    type: 'remote',
    format: 'binary',
    url: 'https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@sing/geo/geosite/category-ir.srs',
    download_detour: 'direct',
  },
  {
    tag: 'geosite-cn',
    type: 'remote',
    format: 'binary',
    url: 'https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@sing/geo/geosite/cn.srs',
    download_detour: 'direct',
  },
  {
    tag: 'geosite-vn',
    type: 'remote',
    format: 'binary',
    url: 'https://github.com/Thaomtam/Geosite-vn/raw/rule-set/Geosite-vn.srs',
    download_detour: 'direct',
  },
  {
    tag: 'geoip-private',
    type: 'remote',
    format: 'binary',
    url: 'https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@sing/geo/geoip/private.srs',
    download_detour: 'direct',
  },
  {
    tag: 'geoip-ir',
    type: 'remote',
    format: 'binary',
    url: 'https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@sing/geo/geoip/ir.srs',
    download_detour: 'direct',
  },
  {
    tag: 'geoip-cn',
    type: 'remote',
    format: 'binary',
    url: 'https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@sing/geo/geoip/cn.srs',
    download_detour: 'direct',
  },
  {
    tag: 'geoip-vn',
    type: 'remote',
    format: 'binary',
    url: 'https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@sing/geo/geoip/vn.srs',
    download_detour: 'direct',
  },
]

const props = defineProps<{
  settings: SubJsonSettingsTarget
}>()

const menu = ref(false)
const enableEditor = ref(false)
const subJsonExt = ref<SubJsonConfig>({})
const lastSynced = ref('')

const levels: readonly string[] = ['trace', 'debug', 'info', 'warn', 'error', 'fatal', 'panic']
const defaultInbAddresses: string[] = [...DEFAULT_INB_ADDRESSES]

const geositeList: ReadonlyArray<{ title: string; value: string }> = [
  { title: 'Private', value: 'geosite-private' },
  { title: 'Ads', value: 'geosite-ads' },
  { title: '🇮🇷 Iran', value: 'geosite-ir' },
  { title: '🇨🇳 China', value: 'geosite-cn' },
  { title: '🇻🇳 Vietnam', value: 'geosite-vn' },
]

const geoList: ReadonlyArray<{ title: string; value: string }> = [
  { title: 'Site-Private', value: 'geosite-private' },
  { title: 'IP-Private', value: 'geoip-private' },
  { title: 'Site-Ads', value: 'geosite-ads' },
  { title: '🇮🇷 Site-Iran', value: 'geosite-ir' },
  { title: '🇮🇷 IP-Iran', value: 'geoip-ir' },
  { title: '🇨🇳 Site-China', value: 'geosite-cn' },
  { title: '🇨🇳 IP-China', value: 'geoip-cn' },
  { title: '🇻🇳 Site-Vietnam', value: 'geosite-vn' },
  { title: '🇻🇳 IP-Vietnam', value: 'geoip-vn' },
]

const dns = computed<SubJsonDns | undefined>(() => subJsonExt.value.dns)
const inbounds = computed<SubJsonInbound[]>(() =>
  Array.isArray(subJsonExt.value.inbounds) ? subJsonExt.value.inbounds : [],
)
const primaryInbound = computed<SubJsonInbound | undefined>(() => inbounds.value[0])
const rules = computed<SubJsonRouteRule[] | undefined>(() =>
  Array.isArray(subJsonExt.value.rules) ? subJsonExt.value.rules : undefined,
)

const updateRuleSets = (): void => {
  const tags: string[] = []
  if (Array.isArray(dns.value?.rules)) {
    for (const rule of dns.value.rules) {
      if (Array.isArray(rule?.rule_set)) {
        tags.push(...rule.rule_set)
      }
    }
  }
  if (Array.isArray(rules.value)) {
    for (const rule of rules.value) {
      if (Array.isArray(rule?.rule_set)) {
        tags.push(...rule.rule_set)
      }
    }
  }
  if (tags.length > 0) {
    subJsonExt.value.rule_set = cloneDefault(DEFAULT_GEO.filter((g) => tags.includes(g.tag)))
  } else {
    delete subJsonExt.value.rule_set
  }
  if (rules.value?.length === 0) {
    delete subJsonExt.value.rules
  }
}

const enableLog = computed<boolean>({
  get: () => subJsonExt.value.log !== undefined,
  set: (value: boolean) => {
    if (value) {
      subJsonExt.value.log = cloneDefault(DEFAULT_LOG)
    } else {
      delete subJsonExt.value.log
    }
  },
})

const enableDns = computed<boolean>({
  get: () => subJsonExt.value.dns !== undefined,
  set: (value: boolean) => {
    if (value) {
      subJsonExt.value.dns = cloneDefault(DEFAULT_DNS)
      if (!Array.isArray(subJsonExt.value.rules)) {
        subJsonExt.value.rules = [{ action: 'sniff' }]
      }
      if (
        !subJsonExt.value.rules.some(
          (rule) => rule?.protocol === 'dns' && rule?.action === 'hijack-dns',
        )
      ) {
        subJsonExt.value.rules.unshift({ protocol: 'dns', action: 'hijack-dns' })
      }
    } else {
      delete subJsonExt.value.dns
      if (Array.isArray(subJsonExt.value.rules)) {
        const filtered = subJsonExt.value.rules.filter((rule) => rule?.protocol !== 'dns')
        if (filtered.length > 0) {
          subJsonExt.value.rules = filtered
        } else {
          delete subJsonExt.value.rules
        }
      }
    }
  },
})

const enableInb = computed<boolean>({
  get: () => subJsonExt.value.inbounds !== undefined,
  set: (value: boolean) => {
    if (value) {
      subJsonExt.value.inbounds = cloneDefault(DEFAULT_INB)
    } else {
      delete subJsonExt.value.inbounds
    }
  },
})

const enableExp = computed<boolean>({
  get: () => subJsonExt.value.experimental !== undefined,
  set: (value: boolean) => {
    if (value) {
      subJsonExt.value.experimental = cloneDefault(DEFAULT_EXP)
    } else {
      delete subJsonExt.value.experimental
    }
  },
})

const proxyDns = computed<SubJsonDnsServer>({
  get: () => dns.value?.servers?.findLast((server) => server.tag === 'proxy-dns') ?? {},
  set: (value: SubJsonDnsServer) => {
    if (!dns.value) {
      return
    }
    if (!Array.isArray(dns.value.servers)) {
      dns.value.servers = []
    }
    const sIndex = dns.value.servers.findIndex((server) => server.tag === 'proxy-dns')
    if (sIndex === -1) {
      dns.value.servers.push({ ...cloneDefault(DEFAULT_DNS_SERVERS[0]), ...value })
    } else {
      dns.value.servers[sIndex] = { ...cloneDefault(DEFAULT_DNS_SERVERS[0]), ...value }
    }
  },
})

const directDns = computed<SubJsonDnsServer>({
  get: () => dns.value?.servers?.findLast((server) => server.tag === 'direct-dns') ?? {},
  set: (value: SubJsonDnsServer) => {
    if (!dns.value) {
      return
    }
    if (!Array.isArray(dns.value.servers)) {
      dns.value.servers = []
    }
    const sIndex = dns.value.servers.findIndex((server) => server.tag === 'direct-dns')
    if (sIndex === -1) {
      dns.value.servers.push({ ...cloneDefault(DEFAULT_DNS_SERVERS[1]), ...value })
    } else {
      dns.value.servers[sIndex] = { ...cloneDefault(DEFAULT_DNS_SERVERS[1]), ...value }
    }
  },
})

const dnsTags = computed<string[]>(
  () =>
    dns.value?.servers
      ?.map((server) => server.tag)
      .filter((tag): tag is string => typeof tag === 'string' && tag.length > 0) ?? [],
)

const dnsToDirect = computed<string[]>({
  get: () => {
    const ruleList = dns.value?.rules
    const ruleIndex =
      ruleList?.findIndex(
        (rule) => rule?.server === 'direct-dns' && Object.hasOwn(rule, 'rule_set'),
      ) ?? -1
    return ruleIndex >= 0 && ruleList ? (ruleList[ruleIndex].rule_set ?? []) : []
  },
  set: (value: string[]) => {
    if (!dns.value) {
      return
    }
    if (!Array.isArray(dns.value.rules)) {
      dns.value.rules = []
    }
    const ruleIndex = dns.value.rules.findIndex(
      (rule) => rule?.server === 'direct-dns' && Object.hasOwn(rule, 'rule_set'),
    )
    if (value.length > 0) {
      if (ruleIndex >= 0) {
        dns.value.rules[ruleIndex].rule_set = value
      } else {
        dns.value.rules.push({ rule_set: value, action: 'route', server: 'direct-dns' })
      }
    } else if (ruleIndex !== -1) {
      dns.value.rules.splice(ruleIndex, 1)
    }
    updateRuleSets()
  },
})

const platformProxy = computed<boolean>({
  get: () => primaryInbound.value?.platform !== undefined,
  set: (value: boolean) => {
    if (!subJsonExt.value.inbounds?.[0]) {
      return
    }
    subJsonExt.value.inbounds[0].platform = value
      ? cloneDefault(DEFAULT_INB[0].platform)
      : undefined
  },
})

const ruleToDirect = computed<string[]>({
  get: () => {
    const ruleList = rules.value
    const ruleIndex =
      ruleList?.findIndex(
        (rule) => rule?.outbound === 'direct' && Object.hasOwn(rule, 'rule_set'),
      ) ?? -1
    return ruleIndex >= 0 && ruleList ? (ruleList[ruleIndex].rule_set ?? []) : []
  },
  set: (value: string[]) => {
    const ruleList = rules.value
    const ruleIndex =
      ruleList?.findIndex(
        (rule) => rule?.outbound === 'direct' && Object.hasOwn(rule, 'rule_set'),
      ) ?? -1
    if (value.length > 0) {
      if (ruleIndex >= 0 && ruleList) {
        ruleList[ruleIndex].rule_set = value
      } else {
        if (!Array.isArray(subJsonExt.value.rules)) {
          subJsonExt.value.rules = []
        }
        subJsonExt.value.rules.push({ rule_set: value, action: 'route', outbound: 'direct' })
      }
    } else if (ruleIndex !== -1 && ruleList) {
      ruleList.splice(ruleIndex, 1)
    }
    updateRuleSets()
  },
})

const ruleToBlock = computed<string[]>({
  get: () => {
    const ruleList = rules.value
    const ruleIndex =
      ruleList?.findIndex((rule) => rule?.action === 'reject' && Object.hasOwn(rule, 'rule_set')) ??
      -1
    return ruleIndex >= 0 && ruleList ? (ruleList[ruleIndex].rule_set ?? []) : []
  },
  set: (value: string[]) => {
    const ruleList = rules.value
    const ruleIndex =
      ruleList?.findIndex((rule) => rule?.action === 'reject' && Object.hasOwn(rule, 'rule_set')) ??
      -1
    if (value.length > 0) {
      if (ruleIndex >= 0 && ruleList) {
        ruleList[ruleIndex].rule_set = value
      } else {
        if (!Array.isArray(subJsonExt.value.rules)) {
          subJsonExt.value.rules = []
        }
        subJsonExt.value.rules.push({ rule_set: value, action: 'reject' })
      }
    } else if (ruleIndex !== -1 && ruleList) {
      ruleList.splice(ruleIndex, 1)
    }
    updateRuleSets()
  },
})

const loadData = (): void => {
  const raw = props.settings.subJsonExt ?? ''
  const parsed = parsePlainObjectJson(raw)
  subJsonExt.value = (parsed ?? {}) as SubJsonConfig
  lastSynced.value =
    Object.keys(subJsonExt.value).length > 0 ? JSON.stringify(subJsonExt.value, null, 2) : ''
}

const openEditor = (): void => {
  enableEditor.value = true
}

const saveEditor = (data: string): void => {
  const parsed = parsePlainObjectJson(data)
  if (parsed === null) {
    push.error({
      message: i18n.global.t('failed') + ': ' + i18n.global.t('error.invalidData'),
      duration: 5000,
    })
    return
  }
  subJsonExt.value = parsed as SubJsonConfig
  enableEditor.value = false
}

onMounted(loadData)

watch(
  () => props.settings.subJsonExt,
  (next) => {
    if ((next ?? '') === lastSynced.value) {
      return
    }
    loadData()
  },
)

watch(
  subJsonExt,
  (value) => {
    const serialized = value && Object.keys(value).length > 0 ? JSON.stringify(value, null, 2) : ''
    lastSynced.value = serialized
    props.settings.subJsonExt = serialized
  },
  { deep: true },
)
</script>
