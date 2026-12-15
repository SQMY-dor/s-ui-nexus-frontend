<template>
  <v-dialog
    transition="dialog-bottom-transition"
    width="100%"
    max-width="860"
    :model-value="isOpen"
    @update:model-value="onDialogUpdate"
  >
    <v-card class="sui-modal-card">
      <div class="sui-modal-header">
        <div class="d-flex align-center ga-3 min-w-0">
          <v-avatar color="primary" variant="tonal" size="34" rounded="md" class="flex-shrink-0">
            <v-icon icon="mdi-routes" size="18" aria-hidden="true" />
          </v-avatar>
          <div class="text-subtitle-1 font-weight-semibold text-truncate">
            {{ $t('actions.' + title) + ' ' + $t('objects.rule') }}
          </div>
        </div>
        <div class="d-flex align-center ga-2 flex-shrink-0">
          <JsonObjectEditor v-model="ruleData" />
          <v-btn
            type="button"
            icon="mdi-close"
            variant="text"
            size="small"
            :aria-label="$t('actions.close')"
            @click="closeModal"
          />
        </div>
      </div>

      <v-divider />

      <div class="sui-modal-body">
        <div class="d-flex align-center justify-space-between flex-wrap ga-2 mb-3">
          <v-switch v-model="logical" color="primary" :label="$t('rule.logical')" hide-details />
          <v-btn
            v-if="logical"
            type="button"
            color="primary"
            variant="tonal"
            size="small"
            prepend-icon="mdi-plus"
            @click="addSubRule"
          >
            {{ $t('actions.add') + ' ' + $t('objects.rule') }}
          </v-btn>
        </div>

        <template v-if="ruleData.type === 'logical'">
          <div v-for="(r, idx) in ruleData.rules" :key="idx" class="sui-sub-panel mb-3">
            <div class="sui-section-header">
              <span>{{ $t('objects.rule') + ' ' + (idx + 1) }}</span>
              <v-btn
                v-if="ruleData.rules.length > 1"
                type="button"
                icon="mdi-delete-outline"
                variant="text"
                color="error"
                size="small"
                :aria-label="$t('actions.del')"
                @click="deleteRule(idx)"
              />
            </div>
            <RuleOptions
              :rule="r"
              :clients="props.clients"
              :in-tags="props.inTags"
              :out-tags="props.outTags"
              :rs-tags="props.rsTags"
            />
          </div>
        </template>
        <RuleOptions
          v-else
          :rule="ruleData.rules[0]"
          :clients="props.clients"
          :in-tags="props.inTags"
          :out-tags="props.outTags"
          :rs-tags="props.rsTags"
        />

        <div class="sui-section-header mt-5">
          <span>{{ $t('admin.action') }}</span>
        </div>

        <v-row>
          <v-col cols="12" sm="6" md="4">
            <v-select
              v-model="ruleData.action"
              :items="actions"
              :label="$t('admin.action')"
              hide-details
              @update:model-value="onActionChange"
            />
          </v-col>
          <v-col v-if="logical" cols="12" sm="6" md="4">
            <v-combobox
              v-model="ruleData.mode"
              :items="['and', 'or']"
              :label="$t('rule.mode')"
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="6" md="4" class="d-flex align-center">
            <v-switch
              v-model="ruleData.invert"
              color="primary"
              :label="$t('rule.invert')"
              hide-details
            />
          </v-col>
        </v-row>

        <div v-if="ruleData.action === 'route'" class="sui-sub-panel mt-4">
          <div class="sui-section-header">
            <span>{{ $t('dns.rule.action.route') }}</span>
          </div>
          <v-row>
            <v-col cols="12" sm="6" md="5">
              <v-select
                v-model="ruleData.outbound"
                :items="props.outTags"
                :label="$t('objects.outbound')"
                hide-details
              />
            </v-col>
          </v-row>
        </div>

        <div v-if="ruleData.action === 'route-options'" class="sui-sub-panel mt-4">
          <div class="sui-section-header">
            <span>{{ $t('dns.rule.action.routeOptions') }}</span>
          </div>
          <v-row>
            <v-col cols="12" sm="6" md="4">
              <v-text-field
                v-model="ruleData.override_address"
                dir="ltr"
                class="sui-mono"
                :label="$t('types.direct.overrideAddr')"
                hide-details
              />
            </v-col>
            <v-col cols="12" sm="6" md="4">
              <v-text-field
                v-model.number="ruleData.override_port"
                type="number"
                min="0"
                max="65535"
                :label="$t('types.direct.overridePort')"
                hide-details
              />
            </v-col>
            <v-col cols="12" sm="6" md="4">
              <v-text-field
                v-model="ruleData.udp_timeout"
                dir="ltr"
                class="sui-mono"
                :label="$t('rule.udpTimeout')"
                hide-details
              />
            </v-col>
            <v-col cols="12" sm="6" md="4" class="d-flex align-center">
              <v-switch
                v-model="ruleData.udp_disable_domain_unmapping"
                :label="$t('rule.udpDisableDomainUnmapping')"
                hide-details
              />
            </v-col>
            <v-col cols="12" sm="6" md="4" class="d-flex align-center">
              <v-switch
                v-model="ruleData.udp_connect"
                :label="$t('rule.udpConnect')"
                hide-details
              />
            </v-col>
          </v-row>
        </div>

        <div v-if="ruleData.action === 'reject'" class="sui-sub-panel mt-4">
          <div class="sui-section-header">
            <span>{{ $t('dns.rule.action.reject') }}</span>
          </div>
          <v-row>
            <v-col cols="12" sm="6" md="4">
              <v-select
                v-model="ruleData.method"
                :items="rejectMethods"
                :label="$t('rule.method')"
                clearable
                hide-details
                @click:clear="delete ruleData.method"
              />
            </v-col>
            <v-col cols="12" sm="6" md="4" class="d-flex align-center">
              <v-switch v-model="ruleData.no_drop" :label="$t('rule.noDrop')" hide-details />
            </v-col>
          </v-row>
        </div>

        <div v-if="ruleData.action === 'sniff'" class="sui-sub-panel mt-4">
          <div class="sui-section-header">
            <span>{{ $t('rule.sniffer') }}</span>
          </div>
          <v-row>
            <v-col cols="12" sm="8">
              <v-select
                v-model="ruleData.sniffer"
                :items="sniffers"
                :label="$t('rule.sniffer')"
                multiple
                chips
                hide-details
              />
            </v-col>
            <v-col cols="12" sm="4">
              <v-text-field
                v-model="ruleData.timeout"
                dir="ltr"
                class="sui-mono"
                :label="$t('rule.timeout')"
                hide-details
              />
            </v-col>
          </v-row>
        </div>

        <div v-if="ruleData.action === 'resolve'" class="sui-sub-panel mt-4">
          <div class="sui-section-header">
            <span>Resolve</span>
          </div>
          <v-row>
            <v-col cols="12" sm="6" md="4">
              <v-select
                v-model="ruleData.strategy"
                :items="strategies"
                :label="$t('rule.strategy')"
                clearable
                hide-details
                @click:clear="delete ruleData.strategy"
              />
            </v-col>
            <v-col cols="12" sm="6" md="4">
              <v-text-field
                v-model="ruleData.server"
                class="sui-mono"
                :label="$t('dns.server')"
                hide-details
              />
            </v-col>
          </v-row>
        </div>
      </div>

      <v-divider />

      <div class="sui-modal-actions">
        <v-btn type="button" variant="text" @click="closeModal">
          {{ $t('actions.close') }}
        </v-btn>
        <v-btn type="button" color="primary" variant="flat" :loading="loading" @click="saveChanges">
          {{ $t('actions.save') }}
        </v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import RuleOptions from '@/components/Rule.vue'
import { actionKeys, type logicalRule, type rule } from '@/types/rules'
import { clonePlain } from './modalUtils'

interface Props {
  modelValue?: boolean
  visible?: boolean
  data?: string
  index?: number
  clients?: string[]
  inTags?: string[]
  outTags?: string[]
  rsTags?: string[]
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: undefined,
  visible: false,
  data: '',
  index: -1,
  clients: () => [],
  inTags: () => [],
  outTags: () => [],
  rsTags: () => [],
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  close: []
  save: [data: Record<string, unknown>]
}>()

type RuleAction = logicalRule['action']

interface RuleFormData {
  type: 'logical' | 'simple'
  mode: 'and' | 'or'
  rules: Partial<rule>[]
  invert?: boolean
  action: RuleAction
  outbound?: string
  override_address?: string
  override_port?: number
  network_strategy?: string
  fallback_delay?: string
  udp_disable_domain_unmapping?: boolean
  udp_connect?: boolean
  udp_timeout?: string
  method?: string
  no_drop?: boolean
  sniffer?: string[]
  timeout?: string
  strategy?: string
  server?: string
  [key: string]: unknown
}

const ROUTE_ACTION_KEYS = [...actionKeys, 'network_strategy', 'fallback_delay']

const actions: readonly { title: string; value: RuleAction }[] = [
  { title: 'Route', value: 'route' },
  { title: 'Route Options', value: 'route-options' },
  { title: 'Bypass', value: 'bypass' },
  { title: 'Reject', value: 'reject' },
  { title: 'Hijack DNS', value: 'hijack-dns' },
  { title: 'Sniff', value: 'sniff' },
  { title: 'Resolve', value: 'resolve' },
]

const rejectMethods = [
  { title: 'Default', value: 'default' },
  { title: 'Drop', value: 'drop' },
]

const sniffers = [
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

const strategies = [
  { title: 'Prefer IPv4', value: 'prefer_ipv4' },
  { title: 'Prefer IPv6', value: 'prefer_ipv6' },
  { title: 'IPv4 Only', value: 'ipv4_only' },
  { title: 'IPv6 Only', value: 'ipv6_only' },
]

const title = ref<'add' | 'edit'>('add')
const loading = ref(false)
const ruleData = ref<RuleFormData>({
  type: 'logical',
  mode: 'and',
  rules: [{}],
  invert: false,
  action: 'route',
  outbound: 'direct',
})

const isOpen = computed<boolean>(() => props.modelValue ?? props.visible)

const logical = computed<boolean>({
  get: (): boolean => ruleData.value.type === 'logical',
  set: (v: boolean): void => {
    ruleData.value.type = v ? 'logical' : 'simple'
    if (!Array.isArray(ruleData.value.rules) || ruleData.value.rules.length === 0) {
      ruleData.value.rules = [{}]
    }
    if (v && !ruleData.value.mode) {
      ruleData.value.mode = 'and'
    }
  },
})

const addSubRule = (): void => {
  ruleData.value.rules.push({})
}

const deleteRule = (index: number): void => {
  ruleData.value.rules.splice(index, 1)
}

const onActionChange = (action: string): void => {
  if (action === 'route' && !ruleData.value.outbound) {
    ruleData.value.outbound = props.outTags[0] ?? 'direct'
  }
}

const updateData = (): void => {
  if (props.index !== -1) {
    const parsed: Record<string, unknown> = props.data
      ? (JSON.parse(props.data) as Record<string, unknown>)
      : {}
    if (parsed.type) {
      const next = parsed as RuleFormData
      if (!Array.isArray(next.rules) || next.rules.length === 0) {
        next.rules = [{}]
      }
      if (!next.mode) {
        next.mode = 'and'
      }
      ruleData.value = next
    } else {
      const childRule: Record<string, unknown> = {}
      const next: RuleFormData = {
        type: 'simple',
        mode: 'and',
        rules: [childRule as Partial<rule>],
        action: 'route',
      }
      Object.keys(parsed).forEach((key) => {
        if (ROUTE_ACTION_KEYS.includes(key)) {
          next[key] = parsed[key]
        } else {
          childRule[key] = parsed[key]
        }
      })
      ruleData.value = next
    }
    title.value = 'edit'
  } else {
    ruleData.value = {
      type: 'simple',
      mode: 'and',
      rules: [{}],
      invert: false,
      action: 'route',
      outbound: props.outTags[0] ?? 'direct',
    }
    title.value = 'add'
  }
}

const closeModal = (): void => {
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
  loading.value = true
  try {
    let newRule: Record<string, unknown> = {
      action: ruleData.value.action,
      invert: ruleData.value.invert ? ruleData.value.invert : undefined,
    }

    // Filter action data
    switch (ruleData.value.action) {
      case 'route':
        newRule.outbound = ruleData.value.outbound
        break
      case 'route-options': {
        const overridePort = Number(ruleData.value.override_port)
        newRule.override_address =
          ruleData.value.override_address && ruleData.value.override_address.length > 0
            ? ruleData.value.override_address
            : undefined
        newRule.override_port =
          Number.isInteger(overridePort) && overridePort >= 1 && overridePort <= 65535
            ? overridePort
            : undefined
        newRule.network_strategy =
          ruleData.value.network_strategy && ruleData.value.network_strategy.length > 0
            ? ruleData.value.network_strategy
            : undefined
        newRule.fallback_delay =
          ruleData.value.fallback_delay && ruleData.value.fallback_delay.length > 0
            ? ruleData.value.fallback_delay
            : undefined
        newRule.udp_disable_domain_unmapping = ruleData.value.udp_disable_domain_unmapping
          ? true
          : undefined
        newRule.udp_connect = ruleData.value.udp_connect ? true : undefined
        newRule.udp_timeout =
          ruleData.value.udp_timeout && ruleData.value.udp_timeout.length > 0
            ? ruleData.value.udp_timeout
            : undefined
        break
      }
      case 'reject':
        newRule.method =
          ruleData.value.method && ruleData.value.method.length > 0
            ? ruleData.value.method
            : undefined
        newRule.no_drop = ruleData.value.no_drop ? true : undefined
        break
      case 'sniff':
        newRule.sniffer =
          Array.isArray(ruleData.value.sniffer) && ruleData.value.sniffer.length > 0
            ? [...ruleData.value.sniffer]
            : undefined
        newRule.timeout =
          ruleData.value.timeout && ruleData.value.timeout.length > 0
            ? ruleData.value.timeout
            : undefined
        break
      case 'resolve':
        newRule.strategy =
          ruleData.value.strategy && ruleData.value.strategy.length > 0
            ? ruleData.value.strategy
            : undefined
        newRule.server =
          ruleData.value.server && ruleData.value.server.length > 0
            ? ruleData.value.server
            : undefined
        break
      default:
        break
    }

    // Add rules
    if (ruleData.value.type === 'simple') {
      newRule = { ...clonePlain(ruleData.value.rules[0] ?? {}), ...newRule }
    } else {
      newRule.type = 'logical'
      newRule.mode = ruleData.value.mode || 'and'
      newRule.rules = clonePlain(ruleData.value.rules ?? [{}])
    }
    emit('save', newRule)
  } finally {
    loading.value = false
  }
}

watch(isOpen, (open) => {
  if (open) {
    updateData()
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
