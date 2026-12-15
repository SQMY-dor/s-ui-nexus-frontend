<template>
  <v-dialog transition="dialog-bottom-transition" width="100%" max-width="860">
    <v-card class="sui-modal-card">
      <div class="sui-modal-header">
        <div class="d-flex align-center ga-3 min-w-0">
          <v-avatar color="primary" variant="tonal" size="34" rounded="md" class="flex-shrink-0">
            <v-icon icon="mdi-filter-variant" size="18" />
          </v-avatar>
          <div class="text-subtitle-1 font-weight-semibold text-truncate">
            {{ $t('actions.' + title) + ' ' + $t('objects.dnsrule') }}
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
              <span>{{ $t('objects.rule') + ' ' + (Number(idx) + 1) }}</span>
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
            <RuleOptions :rule="r" :clients="clients" :in-tags="inTags" :rule-sets="ruleSets" />
          </div>
        </template>
        <RuleOptions
          v-else
          :rule="ruleData.rules[0]"
          :clients="clients"
          :in-tags="inTags"
          :rule-sets="ruleSets"
        />

        <div class="sui-section-header mt-5">
          <span>{{ $t('dns.rule.action.title') }}</span>
        </div>

        <v-row>
          <v-col cols="12" sm="6" md="4">
            <v-select
              v-model="ruleData.action"
              :items="actions"
              :label="$t('dns.rule.action.title')"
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

        <div v-if="['route', 'route-options'].includes(ruleData.action)" class="sui-sub-panel mt-4">
          <div class="sui-section-header">
            <span>{{ $t('dns.rule.action.route') }}</span>
          </div>
          <v-row v-if="ruleData.action === 'route'" class="mb-2">
            <v-col cols="12" sm="6" md="4">
              <v-select
                v-model="ruleData.server"
                :items="serverTags"
                :label="$t('dns.server')"
                hide-details
              />
            </v-col>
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
          </v-row>
          <v-row>
            <v-col cols="12" sm="6" md="4" class="d-flex align-center">
              <v-switch
                v-model="ruleData.disable_cache"
                :label="$t('dns.disableCache')"
                hide-details
              />
            </v-col>
            <v-col cols="12" sm="6" md="4">
              <v-text-field
                v-model.number="ruleData.rewrite_ttl"
                type="number"
                min="0"
                :label="$t('dns.rule.action.rewriteTtl')"
                hide-details
              />
            </v-col>
            <v-col cols="12" sm="6" md="4">
              <v-text-field
                v-model="ruleData.client_subnet"
                dir="ltr"
                class="sui-mono"
                :label="$t('dns.rule.action.clientSubnet')"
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
                :items="[
                  { title: 'Default', value: 'default' },
                  { title: 'Drop', value: 'drop' },
                ]"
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

        <div v-if="ruleData.action === 'predefined'" class="sui-sub-panel mt-4">
          <div class="sui-section-header">
            <span>{{ $t('dns.rule.action.predefined') }}</span>
          </div>
          <v-row>
            <v-col cols="12" sm="6" md="4">
              <v-select
                v-model="ruleData.rcode"
                :items="predefinedRcode"
                :label="$t('dns.rule.action.rcode')"
                clearable
                hide-details
                @click:clear="delete ruleData.rcode"
              />
            </v-col>
          </v-row>
          <v-row v-if="ruleData.rcode === 'NOERROR'" class="mt-2">
            <v-col cols="12">
              <v-text-field
                v-model="answer"
                dir="ltr"
                class="sui-mono"
                :label="$t('dns.rule.action.answer') + ' ' + $t('commaSeparated')"
                hide-details
              />
            </v-col>
            <v-col cols="12">
              <v-text-field
                v-model="ns"
                dir="ltr"
                class="sui-mono"
                :label="$t('dns.rule.action.ns') + ' ' + $t('commaSeparated')"
                hide-details
              />
            </v-col>
            <v-col cols="12">
              <v-text-field
                v-model="extra"
                dir="ltr"
                class="sui-mono"
                :label="$t('dns.rule.action.extra') + ' ' + $t('commaSeparated')"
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
import RuleOptions from '@/components/DnsRule.vue'
import { i18n } from '@/locales'
import { actionDnsRuleKeys, type dnsRule, type logicalDnsRule } from '@/types/dns'
import { clonePlain } from './modalUtils'

interface EditableDnsRule extends Omit<logicalDnsRule, 'rules'> {
  rules: Record<string, unknown>[]
  [key: string]: unknown
}

const props = withDefaults(
  defineProps<{
    visible?: boolean
    data?: string
    index?: number
    clients?: string[]
    inTags?: string[]
    serverTags?: string[]
    ruleSets?: string[]
  }>(),
  {
    visible: false,
    data: '',
    index: -1,
    clients: () => [],
    inTags: () => [],
    serverTags: () => [],
    ruleSets: () => [],
  },
)

const emit = defineEmits<{
  close: []
  save: [rule: Record<string, unknown>]
}>()

const title = ref('add')
const loading = ref(false)
const ruleData = ref<EditableDnsRule>({
  type: 'logical',
  mode: 'and',
  rules: [{}],
  invert: false,
  action: 'route',
  server: 'local',
})

const strategies = [
  { title: 'Prefer IPv4', value: 'prefer_ipv4' },
  { title: 'Prefer IPv6', value: 'prefer_ipv6' },
  { title: 'IPv4 Only', value: 'ipv4_only' },
  { title: 'IPv6 Only', value: 'ipv6_only' },
]

const actions = computed(() => [
  { title: i18n.global.t('dns.rule.action.route'), value: 'route' },
  { title: i18n.global.t('dns.rule.action.routeOptions'), value: 'route-options' },
  { title: i18n.global.t('dns.rule.action.reject'), value: 'reject' },
  { title: i18n.global.t('dns.rule.action.predefined'), value: 'predefined' },
])

const predefinedRcode = computed(() => [
  { title: i18n.global.t('dns.rule.action.rcodes.noError'), value: 'NOERROR' },
  { title: i18n.global.t('dns.rule.action.rcodes.formerr'), value: 'FORMERR' },
  { title: i18n.global.t('dns.rule.action.rcodes.servFail'), value: 'SERVFAIL' },
  { title: i18n.global.t('dns.rule.action.rcodes.nxDomain'), value: 'NXDOMAIN' },
  { title: i18n.global.t('dns.rule.action.rcodes.notImp'), value: 'NOTIMP' },
  { title: i18n.global.t('dns.rule.action.rcodes.refused'), value: 'REFUSED' },
])

const logical = computed<boolean>({
  get: () => ruleData.value.type === 'logical',
  set: (v: boolean) => {
    ruleData.value.type = v ? 'logical' : 'simple'
    if (!Array.isArray(ruleData.value.rules) || ruleData.value.rules.length === 0) {
      ruleData.value.rules = [{}]
    }
    if (v && !ruleData.value.mode) {
      ruleData.value.mode = 'and'
    }
  },
})

const answer = computed<string>({
  get: () =>
    (ruleData.value.answer?.length ?? 0) > 0 ? (ruleData.value.answer ?? []).join(',') : '',
  set: (v: string) => {
    const items = String(v ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    ruleData.value.answer = items.length > 0 ? items : undefined
  },
})

const ns = computed<string>({
  get: () => ((ruleData.value.ns?.length ?? 0) > 0 ? (ruleData.value.ns ?? []).join(',') : ''),
  set: (v: string) => {
    const items = String(v ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    ruleData.value.ns = items.length > 0 ? items : undefined
  },
})

const extra = computed<string>({
  get: () =>
    (ruleData.value.extra?.length ?? 0) > 0 ? (ruleData.value.extra ?? []).join(',') : '',
  set: (v: string) => {
    const items = String(v ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    ruleData.value.extra = items.length > 0 ? items : undefined
  },
})

function onActionChange(action: string): void {
  if (action === 'route' && !ruleData.value.server) {
    ruleData.value.server = props.serverTags?.[0] ?? 'local'
  }
}

function addSubRule(): void {
  ruleData.value.rules.push({} as Partial<dnsRule>)
}

function deleteRule(idx: number): void {
  ruleData.value.rules.splice(idx, 1)
}

function updateData(): void {
  if (props.index !== -1) {
    const newData = (props.data ? JSON.parse(props.data) : {}) as Record<string, unknown>
    if (newData.type) {
      ruleData.value = newData as EditableDnsRule
      if (!Array.isArray(ruleData.value.rules) || ruleData.value.rules.length === 0) {
        ruleData.value.rules = [{}]
      }
      if (!ruleData.value.mode) {
        ruleData.value.mode = 'and'
      }
    } else {
      const nextRule: EditableDnsRule = {
        type: 'simple',
        mode: 'and',
        rules: [{}],
        invert: false,
        action: 'route',
      }
      Object.keys(newData).forEach((key) => {
        if (actionDnsRuleKeys.includes(key)) {
          nextRule[key] = newData[key]
        } else {
          nextRule.rules[0][key] = newData[key]
        }
      })
      ruleData.value = nextRule
    }
    title.value = 'edit'
  } else {
    ruleData.value = {
      type: 'simple',
      mode: 'and',
      rules: [{}],
      invert: false,
      action: 'route',
      server: props.serverTags?.[0] ?? 'local',
    }
    title.value = 'add'
  }
}

function closeModal(): void {
  emit('close')
}

function saveChanges(): void {
  loading.value = true
  try {
    let newRule: Record<string, unknown> = {
      action: ruleData.value.action,
      invert: ruleData.value.invert ? ruleData.value.invert : undefined,
    }

    const ttl = Number(ruleData.value.rewrite_ttl)
    const validTtl = Number.isInteger(ttl) && ttl > 0 ? ttl : undefined

    // Filter action data
    switch (ruleData.value.action) {
      case 'route':
        newRule.server = ruleData.value.server
        newRule.strategy =
          (ruleData.value.strategy?.length ?? 0) > 0 ? ruleData.value.strategy : undefined
        newRule.disable_cache = ruleData.value.disable_cache ? true : undefined
        newRule.rewrite_ttl = validTtl
        newRule.client_subnet =
          (ruleData.value.client_subnet?.length ?? 0) > 0 ? ruleData.value.client_subnet : undefined
        break
      case 'route-options':
        newRule.disable_cache = ruleData.value.disable_cache ? true : undefined
        newRule.rewrite_ttl = validTtl
        newRule.client_subnet =
          (ruleData.value.client_subnet?.length ?? 0) > 0 ? ruleData.value.client_subnet : undefined
        break
      case 'reject':
        newRule.method =
          (ruleData.value.method?.length ?? 0) > 0 ? ruleData.value.method : undefined
        newRule.no_drop = ruleData.value.no_drop ? true : undefined
        break
      case 'predefined':
        newRule.rcode = (ruleData.value.rcode?.length ?? 0) > 0 ? ruleData.value.rcode : undefined
        if (ruleData.value.rcode === 'NOERROR') {
          newRule.answer =
            (ruleData.value.answer?.length ?? 0) > 0
              ? [...(ruleData.value.answer ?? [])]
              : undefined
          newRule.ns =
            (ruleData.value.ns?.length ?? 0) > 0 ? [...(ruleData.value.ns ?? [])] : undefined
          newRule.extra =
            (ruleData.value.extra?.length ?? 0) > 0 ? [...(ruleData.value.extra ?? [])] : undefined
        }
        break
      default:
        break
    }

    // Add rules
    if (ruleData.value.type === 'simple') {
      newRule = { ...clonePlain(ruleData.value.rules?.[0] ?? {}), ...newRule }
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

watch(
  () => props.visible,
  (newValue) => {
    if (newValue) {
      updateData()
    }
  },
)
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
