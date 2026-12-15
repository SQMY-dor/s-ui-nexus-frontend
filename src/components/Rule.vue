<template>
  <ExpTextarea
    v-model="expTextarea.visible"
    :label="expTextarea.title"
    :content="expTextarea.content"
    @update="saveExpTextarea"
    @close="closeExpTextarea"
  />
  <v-card class="sui-inherit-card">
    <v-row>
      <v-col v-if="optionInbound" cols="12">
        <v-combobox
          v-model="rule.inbound"
          :items="inTags"
          :label="$t('pages.inbounds')"
          multiple
          chips
          hide-details
        />
      </v-col>
      <v-col v-if="optionClient" cols="12">
        <v-combobox
          v-model="rule.auth_user"
          :items="clients"
          :label="$t('pages.clients')"
          multiple
          chips
          hide-details
        />
      </v-col>
      <v-col v-if="optionIPver" cols="12" sm="6" md="4">
        <v-select
          v-model.number="rule.ip_version"
          hide-details
          :label="$t('rule.ipVer')"
          :items="[4, 6]"
        />
      </v-col>
      <v-col v-if="optionNetwork" cols="12" sm="6" md="4">
        <v-select
          v-model="rule.network"
          hide-details
          multiple
          chips
          :label="$t('network')"
          :items="['tcp', 'udp', 'icmp']"
        />
      </v-col>
      <v-col v-if="optionProtocol" cols="12" sm="6">
        <v-select
          v-model="rule.protocol"
          :items="protocols"
          :label="$t('protocol')"
          multiple
          chips
          hide-details
        />
      </v-col>
    </v-row>
    <v-row v-if="optionDomain">
      <v-col cols="12" sm="6" md="4">
        <v-select
          v-model="domainOption"
          hide-details
          :items="domainKeys"
          @update:model-value="updateDomainOption"
        />
      </v-col>
      <v-col v-if="rule.domain !== undefined" cols="12" sm="6">
        <v-textarea
          v-model="domain"
          :label="$t('rule.domain')"
          hide-details
          rows="5"
          no-resize
          density="compact"
        >
          <template #append>
            <v-btn
              type="button"
              icon="mdi-arrow-expand"
              variant="text"
              size="small"
              :aria-label="$t('rule.domain')"
              @click="openExpTextarea($t('rule.domain'), 'domain')"
            />
          </template>
        </v-textarea>
      </v-col>
      <v-col v-if="rule.domain_suffix !== undefined" cols="12" sm="6">
        <v-textarea
          v-model="domainSuffix"
          :label="$t('rule.domainSufix')"
          hide-details
          rows="5"
          no-resize
          density="compact"
        >
          <template #append>
            <v-btn
              type="button"
              icon="mdi-arrow-expand"
              variant="text"
              size="small"
              :aria-label="$t('rule.domainSufix')"
              @click="openExpTextarea($t('rule.domainSufix'), 'domain_suffix')"
            />
          </template>
        </v-textarea>
      </v-col>
      <v-col v-if="rule.domain_keyword !== undefined" cols="12" sm="6">
        <v-textarea
          v-model="domainKeyword"
          :label="$t('rule.domainKw')"
          hide-details
          rows="5"
          no-resize
          density="compact"
        >
          <template #append>
            <v-btn
              type="button"
              icon="mdi-arrow-expand"
              variant="text"
              size="small"
              :aria-label="$t('rule.domainKw')"
              @click="openExpTextarea($t('rule.domainKw'), 'domain_keyword')"
            />
          </template>
        </v-textarea>
      </v-col>
      <v-col v-if="rule.domain_regex !== undefined" cols="12" sm="6">
        <v-textarea
          v-model="domainRegex"
          :label="$t('rule.domainRgx')"
          hide-details
          rows="5"
          no-resize
          density="compact"
        >
          <template #append>
            <v-btn
              type="button"
              icon="mdi-arrow-expand"
              variant="text"
              size="small"
              :aria-label="$t('rule.domainRgx')"
              @click="openExpTextarea($t('rule.domainRgx'), 'domain_regex')"
            />
          </template>
        </v-textarea>
      </v-col>
      <v-col v-if="rule.ip_cidr !== undefined" cols="12" sm="6">
        <v-textarea
          v-model="ipCidr"
          :label="$t('rule.ip')"
          hide-details
          rows="5"
          no-resize
          density="compact"
        >
          <template #append>
            <v-btn
              type="button"
              icon="mdi-arrow-expand"
              variant="text"
              size="small"
              :aria-label="$t('rule.ip')"
              @click="openExpTextarea($t('rule.ip'), 'ip_cidr')"
            />
          </template>
        </v-textarea>
      </v-col>
      <v-col v-if="rule.ip_is_private !== undefined" cols="12" sm="6">
        <v-switch
          v-model="rule.ip_is_private"
          color="primary"
          :label="$t('rule.privateIp')"
          hide-details
        />
      </v-col>
    </v-row>
    <v-row v-if="optionPort">
      <v-col cols="12" sm="6" md="4">
        <v-select
          v-model="portOption"
          hide-details
          :items="portKeys"
          @update:model-value="updatePortOption"
        />
      </v-col>
      <v-col v-if="rule.port !== undefined" cols="12" sm="6">
        <v-textarea
          v-model="port"
          :label="$t('rule.port')"
          hide-details
          rows="5"
          no-resize
          density="compact"
        >
          <template #append>
            <v-btn
              type="button"
              icon="mdi-arrow-expand"
              variant="text"
              size="small"
              :aria-label="$t('rule.port')"
              @click="openExpTextarea($t('rule.port'), 'port')"
            />
          </template>
        </v-textarea>
      </v-col>
      <v-col v-if="rule.port_range !== undefined" cols="12" sm="6">
        <v-textarea
          v-model="portRange"
          :label="$t('rule.portRange')"
          hide-details
          rows="5"
          no-resize
          density="compact"
        >
          <template #append>
            <v-btn
              type="button"
              icon="mdi-arrow-expand"
              variant="text"
              size="small"
              :aria-label="$t('rule.portRange')"
              @click="openExpTextarea($t('rule.portRange'), 'port_range')"
            />
          </template>
        </v-textarea>
      </v-col>
    </v-row>
    <v-row v-if="optionSrcIP">
      <v-col cols="12" sm="6" md="4">
        <v-select
          v-model="srcIPOption"
          hide-details
          :items="srcIPKeys"
          @update:model-value="updateSrcIPOption"
        />
      </v-col>
      <v-col v-if="rule.source_ip_cidr !== undefined" cols="12" sm="6">
        <v-textarea
          v-model="sourceIpCidr"
          :label="$t('rule.srcCidr')"
          hide-details
          rows="5"
          no-resize
          density="compact"
        >
          <template #append>
            <v-btn
              type="button"
              icon="mdi-arrow-expand"
              variant="text"
              size="small"
              :aria-label="$t('rule.srcCidr')"
              @click="openExpTextarea($t('rule.srcCidr'), 'source_ip_cidr')"
            />
          </template>
        </v-textarea>
      </v-col>
      <v-col v-if="rule.source_ip_is_private !== undefined" cols="12" sm="6">
        <v-switch
          v-model="rule.source_ip_is_private"
          color="primary"
          :label="$t('rule.srcPrivateIp')"
          hide-details
        />
      </v-col>
    </v-row>
    <v-row v-if="optionSrcPort">
      <v-col cols="12" sm="6" md="4">
        <v-select
          v-model="srcPortOption"
          hide-details
          :items="srcPortKeys"
          @update:model-value="updateSrcPortOption"
        />
      </v-col>
      <v-col v-if="rule.source_port !== undefined" cols="12" sm="6">
        <v-textarea
          v-model="sourcePort"
          :label="$t('rule.srcPort')"
          hide-details
          rows="5"
          no-resize
          density="compact"
        >
          <template #append>
            <v-btn
              type="button"
              icon="mdi-arrow-expand"
              variant="text"
              size="small"
              :aria-label="$t('rule.srcPort')"
              @click="openExpTextarea($t('rule.srcPort'), 'source_port')"
            />
          </template>
        </v-textarea>
      </v-col>
      <v-col v-if="rule.source_port_range !== undefined" cols="12" sm="6">
        <v-textarea
          v-model="sourcePortRange"
          :label="$t('rule.srcPortRange')"
          hide-details
          rows="5"
          no-resize
          density="compact"
        >
          <template #append>
            <v-btn
              type="button"
              icon="mdi-arrow-expand"
              variant="text"
              size="small"
              :aria-label="$t('rule.srcPortRange')"
              @click="openExpTextarea($t('rule.srcPortRange'), 'source_port_range')"
            />
          </template>
        </v-textarea>
      </v-col>
    </v-row>
    <v-row v-if="optionPreferredBy">
      <v-col cols="12" sm="6">
        <v-combobox
          v-model="rule.preferred_by"
          :items="outTags?.length ? outTags : inTags"
          :label="$t('rule.preferredBy')"
          multiple
          chips
          hide-details
        />
      </v-col>
    </v-row>
    <v-row v-if="optionInterface">
      <v-col cols="12" sm="6" md="4">
        <v-select
          v-model="interfaceOption"
          hide-details
          :items="interfaceKeys"
          @update:model-value="updateInterfaceOption"
        />
      </v-col>
      <v-col
        v-if="
          rule.interface_address !== undefined ||
          rule.network_interface_address !== undefined ||
          rule.default_interface_address !== undefined
        "
        cols="12"
        sm="6"
      >
        <v-textarea
          v-model="interfaceAddr"
          :label="$t('rule.interfaceAddr')"
          hide-details
          rows="5"
          no-resize
          density="compact"
        >
          <template #append>
            <v-btn
              type="button"
              icon="mdi-arrow-expand"
              variant="text"
              size="small"
              :aria-label="$t('rule.interfaceAddr')"
              @click="openExpTextarea($t('rule.interfaceAddr'), interfaceOption)"
            />
          </template>
        </v-textarea>
      </v-col>
    </v-row>
    <v-row v-if="optionRuleSet">
      <v-col cols="12" sm="6">
        <v-combobox
          v-model="rule.rule_set"
          :items="rsTags"
          :label="$t('rule.ruleset')"
          multiple
          chips
          hide-details
        />
      </v-col>
      <v-col cols="12" sm="6">
        <v-switch
          v-model="rule.rule_set_ip_cidr_match_source"
          color="primary"
          :label="$t('rule.rulesetMatchSrc')"
          hide-details
        />
      </v-col>
    </v-row>
    <v-card-actions>
      <v-spacer />
      <v-menu v-model="menu" :close-on-content-click="false" location="start">
        <template #activator="{ props: menuProps }">
          <v-btn v-bind="menuProps" type="button" variant="tonal">
            {{ $t('rule.options') }}
          </v-btn>
        </template>
        <v-card>
          <v-list>
            <v-list-item>
              <v-switch
                v-model="optionInbound"
                color="primary"
                :label="$t('pages.inbounds')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionClient"
                color="primary"
                :label="$t('pages.clients')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionIPver"
                color="primary"
                :label="$t('rule.ipVer')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionNetwork"
                color="primary"
                :label="$t('network')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionProtocol"
                color="primary"
                :label="$t('protocol')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionDomain"
                color="primary"
                :label="$t('rule.domainRules')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch v-model="optionPort" color="primary" :label="$t('in.port')" hide-details />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionSrcIP"
                color="primary"
                :label="$t('rule.srcIpRules')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionSrcPort"
                color="primary"
                :label="$t('rule.srcPortRules')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionPreferredBy"
                color="primary"
                :label="$t('rule.preferredBy')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionInterface"
                color="primary"
                :label="$t('rule.interfaceAddr')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionRuleSet"
                color="primary"
                :label="$t('rule.ruleset')"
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
import ExpTextarea from '@/components/ExpTextarea.vue'
import { type rule as RouteRule } from '@/types/rules'
import { parsePortList, parsePortListFromTokens } from './helpers'

type DomainKey =
  'domain' | 'domain_suffix' | 'domain_keyword' | 'domain_regex' | 'ip_cidr' | 'ip_is_private'
type InterfaceKey = 'interface_address' | 'network_interface_address' | 'default_interface_address'
type PortKey = 'port' | 'port_range'
type SrcIpKey = 'source_ip_cidr' | 'source_ip_is_private'
type SrcPortKey = 'source_port' | 'source_port_range'
type StringListRuleKey =
  | 'domain'
  | 'domain_suffix'
  | 'domain_keyword'
  | 'domain_regex'
  | 'ip_cidr'
  | 'port_range'
  | 'source_ip_cidr'
  | 'source_port_range'
  | InterfaceKey
type ExpandableRuleKey = StringListRuleKey | 'port' | 'source_port'

const props = defineProps<{
  rule: Partial<RouteRule>
  clients?: string[]
  inTags?: string[]
  outTags?: string[]
  rsTags?: string[]
  deleteable?: boolean
}>()

const menu = ref(false)
const domainKeys: readonly DomainKey[] = [
  'domain',
  'domain_suffix',
  'domain_keyword',
  'domain_regex',
  'ip_cidr',
  'ip_is_private',
]
const interfaceKeys: readonly InterfaceKey[] = [
  'interface_address',
  'network_interface_address',
  'default_interface_address',
]
const portKeys: readonly PortKey[] = ['port', 'port_range']
const srcIPKeys: readonly SrcIpKey[] = ['source_ip_cidr', 'source_ip_is_private']
const srcPortKeys: readonly SrcPortKey[] = ['source_port', 'source_port_range']

const domainOption = ref<DomainKey>('domain')
const interfaceOption = ref<InterfaceKey>('interface_address')
const portOption = ref<PortKey>('port')
const srcIPOption = ref<SrcIpKey>('source_ip_cidr')
const srcPortOption = ref<SrcPortKey>('source_port')

const protocols: ReadonlyArray<{ title: string; value: string }> = [
  { title: 'HTTP', value: 'http' },
  { title: 'TLS', value: 'tls' },
  { title: 'QUIC', value: 'quic' },
  { title: 'STUN', value: 'stun' },
  { title: 'DNS', value: 'dns' },
  { title: 'BitTorrent', value: 'bittorrent' },
  { title: 'DTLS', value: 'dtls' },
  { title: 'SSH', value: 'ssh' },
  { title: 'RDP', value: 'rdp' },
  { title: 'NTP', value: 'ntp' },
]

const expTextarea = ref<{
  visible: boolean
  title: string
  content: string
  object: ExpandableRuleKey | ''
}>({
  visible: false,
  title: '',
  content: '',
  object: '',
})

const optionInbound = computed<boolean>({
  get: () => props.rule.inbound !== undefined,
  set: (value: boolean) => {
    props.rule.inbound = value ? [] : undefined
  },
})

const optionClient = computed<boolean>({
  get: () => props.rule.auth_user !== undefined,
  set: (value: boolean) => {
    props.rule.auth_user = value ? [] : undefined
  },
})

const optionIPver = computed<boolean>({
  get: () => props.rule.ip_version !== undefined,
  set: (value: boolean) => {
    props.rule.ip_version = value ? 4 : undefined
  },
})

const optionProtocol = computed<boolean>({
  get: () => props.rule.protocol !== undefined,
  set: (value: boolean) => {
    props.rule.protocol = value ? ['http'] : undefined
  },
})

const optionDomain = computed<boolean>({
  get: () => domainKeys.some((key) => props.rule[key] !== undefined),
  set: (value: boolean) => {
    if (value) {
      props.rule.domain = []
    } else {
      for (const key of domainKeys) {
        delete props.rule[key]
      }
    }
    domainOption.value = 'domain'
  },
})

const optionPort = computed<boolean>({
  get: () => portKeys.some((key) => props.rule[key] !== undefined),
  set: (value: boolean) => {
    if (value) {
      props.rule.port = []
    } else {
      for (const key of portKeys) {
        delete props.rule[key]
      }
    }
    portOption.value = 'port'
  },
})

const optionSrcIP = computed<boolean>({
  get: () => srcIPKeys.some((key) => props.rule[key] !== undefined),
  set: (value: boolean) => {
    if (value) {
      props.rule.source_ip_cidr = []
    } else {
      for (const key of srcIPKeys) {
        delete props.rule[key]
      }
    }
    srcIPOption.value = 'source_ip_cidr'
  },
})

const optionSrcPort = computed<boolean>({
  get: () => srcPortKeys.some((key) => props.rule[key] !== undefined),
  set: (value: boolean) => {
    if (value) {
      props.rule.source_port = []
    } else {
      for (const key of srcPortKeys) {
        delete props.rule[key]
      }
    }
    srcPortOption.value = 'source_port'
  },
})

const optionPreferredBy = computed<boolean>({
  get: () => props.rule.preferred_by !== undefined,
  set: (value: boolean) => {
    props.rule.preferred_by = value ? [] : undefined
  },
})

const optionInterface = computed<boolean>({
  get: () => interfaceKeys.some((key) => props.rule[key] !== undefined),
  set: (value: boolean) => {
    if (value) {
      props.rule.interface_address = []
    } else {
      for (const key of interfaceKeys) {
        delete props.rule[key]
      }
    }
    interfaceOption.value = 'interface_address'
  },
})

const optionRuleSet = computed<boolean>({
  get: () => props.rule.rule_set !== undefined,
  set: (value: boolean) => {
    if (value) {
      props.rule.rule_set = []
      props.rule.rule_set_ip_cidr_match_source = false
    } else {
      delete props.rule.rule_set
      delete props.rule.rule_set_ip_cidr_match_source
    }
  },
})

const optionNetwork = computed<boolean>({
  get: () => props.rule.network !== undefined,
  set: (value: boolean) => {
    props.rule.network = value ? [] : undefined
  },
})

const syncOptions = (): void => {
  const rule = props.rule
  if (!rule) {
    return
  }
  const activeKey = <K extends keyof RouteRule>(keys: readonly K[], fallback: K): K =>
    keys.find((key) => rule[key] !== undefined) ?? fallback
  if (optionDomain.value) {
    domainOption.value = activeKey(domainKeys, 'domain')
  }
  if (optionPort.value) {
    portOption.value = activeKey(portKeys, 'port')
  }
  if (optionSrcIP.value) {
    srcIPOption.value = activeKey(srcIPKeys, 'source_ip_cidr')
  }
  if (optionSrcPort.value) {
    srcPortOption.value = activeKey(srcPortKeys, 'source_port')
  }
  if (optionInterface.value) {
    interfaceOption.value = activeKey(interfaceKeys, 'interface_address')
  }
}

watch(() => props.rule, syncOptions, { immediate: true })

const updateDomainOption = (option: DomainKey): void => {
  for (const key of domainKeys) {
    delete props.rule[key]
  }
  if (option === 'ip_is_private') {
    props.rule.ip_is_private = false
  } else {
    props.rule[option] = []
  }
}

const updatePortOption = (option: PortKey): void => {
  for (const key of portKeys) {
    delete props.rule[key]
  }
  if (option === 'port') {
    props.rule.port = []
  } else {
    props.rule.port_range = []
  }
}

const updateSrcIPOption = (option: SrcIpKey): void => {
  for (const key of srcIPKeys) {
    delete props.rule[key]
  }
  if (option === 'source_ip_is_private') {
    props.rule.source_ip_is_private = false
  } else {
    props.rule.source_ip_cidr = []
  }
}

const updateSrcPortOption = (option: SrcPortKey): void => {
  for (const key of srcPortKeys) {
    delete props.rule[key]
  }
  if (option === 'source_port') {
    props.rule.source_port = []
  } else {
    props.rule.source_port_range = []
  }
}

const updateInterfaceOption = (option: InterfaceKey): void => {
  for (const key of interfaceKeys) {
    delete props.rule[key]
  }
  props.rule[option] = []
}

const parseLines = (value: string): string[] =>
  value.length > 0
    ? value
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0)
    : []

const openExpTextarea = (title: string, object: ExpandableRuleKey): void => {
  const existing = props.rule[object]
  expTextarea.value.title = title
  expTextarea.value.content = Array.isArray(existing) ? existing.join('\n') : ''
  expTextarea.value.object = object
  expTextarea.value.visible = true
}

const closeExpTextarea = (): void => {
  expTextarea.value.visible = false
  expTextarea.value.title = ''
  expTextarea.value.object = ''
}

const saveExpTextarea = (results: string[]): void => {
  const key = expTextarea.value.object
  if (key && props.rule) {
    if (key === 'port' || key === 'source_port') {
      props.rule[key] = [...new Set(parsePortListFromTokens(results))]
    } else {
      props.rule[key] = results
    }
  }
  closeExpTextarea()
}

const domain = computed<string>({
  get: () => props.rule.domain?.join('\n') ?? '',
  set: (value: string) => {
    props.rule.domain = parseLines(value)
  },
})

const domainSuffix = computed<string>({
  get: () => props.rule.domain_suffix?.join('\n') ?? '',
  set: (value: string) => {
    props.rule.domain_suffix = parseLines(value)
  },
})

const domainKeyword = computed<string>({
  get: () => props.rule.domain_keyword?.join('\n') ?? '',
  set: (value: string) => {
    props.rule.domain_keyword = parseLines(value)
  },
})

const domainRegex = computed<string>({
  get: () => props.rule.domain_regex?.join('\n') ?? '',
  set: (value: string) => {
    props.rule.domain_regex = parseLines(value)
  },
})

const ipCidr = computed<string>({
  get: () => props.rule.ip_cidr?.join('\n') ?? '',
  set: (value: string) => {
    props.rule.ip_cidr = parseLines(value)
  },
})

const port = computed<string>({
  get: () => props.rule.port?.join('\n') ?? '',
  set: (value: string) => {
    if (!value.endsWith('\n')) {
      props.rule.port = parsePortList(value, '\n')
    }
  },
})

const portRange = computed<string>({
  get: () => props.rule.port_range?.join('\n') ?? '',
  set: (value: string) => {
    props.rule.port_range = parseLines(value)
  },
})

const sourceIpCidr = computed<string>({
  get: () => props.rule.source_ip_cidr?.join('\n') ?? '',
  set: (value: string) => {
    props.rule.source_ip_cidr = parseLines(value)
  },
})

const sourcePort = computed<string>({
  get: () => props.rule.source_port?.join('\n') ?? '',
  set: (value: string) => {
    if (!value.endsWith('\n')) {
      props.rule.source_port = parsePortList(value, '\n')
    }
  },
})

const sourcePortRange = computed<string>({
  get: () => props.rule.source_port_range?.join('\n') ?? '',
  set: (value: string) => {
    props.rule.source_port_range = parseLines(value)
  },
})

const interfaceAddr = computed<string>({
  get: () => {
    const key = interfaceKeys.find((candidate) => props.rule[candidate] !== undefined)
    return key ? (props.rule[key]?.join('\n') ?? '') : ''
  },
  set: (value: string) => {
    const key = interfaceKeys.find((candidate) => props.rule[candidate] !== undefined)
    if (key) {
      props.rule[key] = parseLines(value)
    }
  },
})
</script>

<style scoped>
.sui-inherit-card {
  background-color: inherit;
}
</style>
