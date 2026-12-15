<template>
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
      <v-col v-if="optionProtocol" cols="12" sm="6">
        <v-combobox
          v-model="rule.protocol"
          :items="['http', 'tls', 'quic', 'stun', 'dns']"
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
        <v-text-field
          v-model="domain"
          :label="$t('rule.domain') + ' ' + $t('commaSeparated')"
          hide-details
        />
      </v-col>
      <v-col v-if="rule.domain_suffix !== undefined" cols="12" sm="6">
        <v-text-field
          v-model="domainSuffix"
          :label="$t('rule.domainSufix') + ' ' + $t('commaSeparated')"
          hide-details
        />
      </v-col>
      <v-col v-if="rule.domain_keyword !== undefined" cols="12" sm="6">
        <v-text-field
          v-model="domainKeyword"
          :label="$t('rule.domainKw') + ' ' + $t('commaSeparated')"
          hide-details
        />
      </v-col>
      <v-col v-if="rule.domain_regex !== undefined" cols="12" sm="6">
        <v-text-field
          v-model="domainRegex"
          :label="$t('rule.domainRgx') + ' ' + $t('commaSeparated')"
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
        <v-text-field
          v-model="port"
          :label="$t('rule.port') + ' ' + $t('commaSeparated')"
          hide-details
        />
      </v-col>
      <v-col v-if="rule.port_range !== undefined" cols="12" sm="6">
        <v-text-field
          v-model="portRange"
          :label="$t('rule.portRange') + ' ' + $t('commaSeparated')"
          hide-details
        />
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
        <v-text-field
          v-model="sourceIpCidr"
          :label="$t('rule.srcCidr') + ' ' + $t('commaSeparated')"
          hide-details
        />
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
        <v-text-field
          v-model="sourcePort"
          :label="$t('rule.srcPort') + ' ' + $t('commaSeparated')"
          hide-details
        />
      </v-col>
      <v-col v-if="rule.source_port_range !== undefined" cols="12" sm="6">
        <v-text-field
          v-model="sourcePortRange"
          :label="$t('rule.srcPortRange') + ' ' + $t('commaSeparated')"
          hide-details
        />
      </v-col>
    </v-row>
    <v-row v-if="optionRuleSet">
      <v-col cols="12" sm="6">
        <v-combobox
          v-model="rule.rule_set"
          :items="ruleSets"
          :label="$t('rule.ruleset')"
          multiple
          chips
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
import { type dnsRule } from '@/types/dns'
import { parsePortList } from './helpers'

type DomainKey = 'domain' | 'domain_suffix' | 'domain_keyword' | 'domain_regex'
type PortKey = 'port' | 'port_range'
type SrcIpKey = 'source_ip_cidr' | 'source_ip_is_private'
type SrcPortKey = 'source_port' | 'source_port_range'

const props = defineProps<{
  rule: Partial<dnsRule>
  clients?: string[]
  inTags?: string[]
  rsTags?: string[]
  deleteable?: boolean
  ruleSets?: string[]
}>()

const menu = ref(false)
const domainKeys: readonly DomainKey[] = [
  'domain',
  'domain_suffix',
  'domain_keyword',
  'domain_regex',
]
const portKeys: readonly PortKey[] = ['port', 'port_range']
const srcIPKeys: readonly SrcIpKey[] = ['source_ip_cidr', 'source_ip_is_private']
const srcPortKeys: readonly SrcPortKey[] = ['source_port', 'source_port_range']

const domainOption = ref<DomainKey>('domain')
const portOption = ref<PortKey>('port')
const srcIPOption = ref<SrcIpKey>('source_ip_cidr')
const srcPortOption = ref<SrcPortKey>('source_port')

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

const optionRuleSet = computed<boolean>({
  get: () => props.rule.rule_set !== undefined,
  set: (value: boolean) => {
    if (value) {
      props.rule.rule_set = []
    } else {
      delete props.rule.rule_set
    }
  },
})

const syncOptions = (): void => {
  const rule = props.rule
  if (!rule) {
    return
  }
  const activeKey = <K extends keyof dnsRule>(keys: readonly K[], fallback: K): K =>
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
}

watch(() => props.rule, syncOptions, { immediate: true })

const updateDomainOption = (option: DomainKey): void => {
  for (const key of domainKeys) {
    delete props.rule[key]
  }
  props.rule[option] = []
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

const domain = computed<string>({
  get: () => props.rule.domain?.join(',') ?? '',
  set: (value: string) => {
    props.rule.domain = value.length > 0 ? value.split(',') : []
  },
})

const domainSuffix = computed<string>({
  get: () => props.rule.domain_suffix?.join(',') ?? '',
  set: (value: string) => {
    props.rule.domain_suffix = value.length > 0 ? value.split(',') : []
  },
})

const domainKeyword = computed<string>({
  get: () => props.rule.domain_keyword?.join(',') ?? '',
  set: (value: string) => {
    props.rule.domain_keyword = value.length > 0 ? value.split(',') : []
  },
})

const domainRegex = computed<string>({
  get: () => props.rule.domain_regex?.join(',') ?? '',
  set: (value: string) => {
    props.rule.domain_regex = value.length > 0 ? value.split(',') : []
  },
})

const port = computed<string>({
  get: () => props.rule.port?.join(',') ?? '',
  set: (value: string) => {
    if (!value.endsWith(',')) {
      props.rule.port = parsePortList(value, ',')
    }
  },
})

const portRange = computed<string>({
  get: () => props.rule.port_range?.join(',') ?? '',
  set: (value: string) => {
    props.rule.port_range = value.length > 0 ? value.split(',') : []
  },
})

const sourceIpCidr = computed<string>({
  get: () => props.rule.source_ip_cidr?.join(',') ?? '',
  set: (value: string) => {
    props.rule.source_ip_cidr = value.length > 0 ? value.split(',') : []
  },
})

const sourcePort = computed<string>({
  get: () => props.rule.source_port?.join(',') ?? '',
  set: (value: string) => {
    if (!value.endsWith(',')) {
      props.rule.source_port = parsePortList(value, ',')
    }
  },
})

const sourcePortRange = computed<string>({
  get: () => props.rule.source_port_range?.join(',') ?? '',
  set: (value: string) => {
    props.rule.source_port_range = value.length > 0 ? value.split(',') : []
  },
})
</script>

<style scoped>
.sui-inherit-card {
  background-color: inherit;
}
</style>
