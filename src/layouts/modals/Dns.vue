<template>
  <v-dialog transition="dialog-bottom-transition" width="100%" max-width="820">
    <v-card class="sui-modal-card">
      <div class="sui-modal-header">
        <div class="d-flex align-center ga-3 min-w-0">
          <v-avatar color="primary" variant="tonal" size="34" rounded="md" class="flex-shrink-0">
            <v-icon icon="mdi-dns-outline" size="18" />
          </v-avatar>
          <div class="text-subtitle-1 font-weight-semibold text-truncate">
            {{ $t('actions.' + title) + ' ' + $t('objects.dnsserver') }}
          </div>
        </div>
        <div class="d-flex align-center ga-2 flex-shrink-0">
          <JsonObjectEditor v-model="dnsServer" />
          <v-btn
            type="button"
            icon="mdi-close"
            variant="text"
            size="small"
            :aria-label="$t('actions.close')"
            @click="close"
          />
        </div>
      </div>

      <v-divider />

      <div class="sui-modal-body">
        <div class="sui-section-header">
          <span>{{ $t('client.basics') }}</span>
        </div>

        <v-row>
          <v-col cols="12" sm="6" md="4">
            <v-select
              v-model="dnsServer.type"
              :items="dnsTypes"
              :label="$t('type')"
              hide-details
              @update:model-value="changeType"
            />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <v-text-field
              v-model="dnsServer.tag"
              class="sui-mono"
              :label="$t('objects.tag')"
              hide-details
            />
          </v-col>
        </v-row>

        <v-row v-if="HasServer.includes(dnsServer.type)" class="mt-2">
          <v-col cols="12" sm="6" md="4">
            <v-text-field
              v-model="dnsServer.server"
              dir="ltr"
              class="sui-mono"
              :label="$t('in.addr')"
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <v-text-field
              v-model.number="dnsServer.server_port"
              type="number"
              min="0"
              :label="$t('in.port')"
              hide-details
            />
          </v-col>
        </v-row>

        <v-row v-if="HasHeaders.includes(dnsServer.type)" class="mt-2">
          <v-col cols="12" sm="8">
            <v-text-field
              v-model="dnsServer.path"
              dir="ltr"
              class="sui-mono"
              :label="$t('transport.path')"
              hide-details
            />
          </v-col>
        </v-row>

        <template v-if="dnsServer.type === 'hosts'">
          <v-row class="mt-2">
            <v-col cols="12" sm="8">
              <v-text-field
                v-model="hostsPath"
                dir="ltr"
                class="sui-mono"
                :label="$t('transport.path') + ' ' + $t('commaSeparated')"
                hide-details
              />
            </v-col>
          </v-row>

          <div class="sui-section-header mt-5">
            <span>{{ $t('dns.rule.action.predefined') }}</span>
            <v-btn
              type="button"
              size="small"
              variant="tonal"
              color="primary"
              prepend-icon="mdi-plus"
              @click="addHostsPredefined"
            >
              {{ $t('actions.add') }}
            </v-btn>
          </div>

          <div v-if="hostsPredefinedRows.length > 0" class="d-flex flex-column ga-2">
            <v-row v-for="(pd, idx) in hostsPredefinedRows" :key="pd.id" align="center">
              <v-col cols="12" sm="5">
                <v-text-field
                  v-model="pd.name"
                  dir="ltr"
                  class="sui-mono"
                  :label="$t('setting.domain')"
                  hide-details
                  @update:model-value="syncHostsPredefined"
                />
              </v-col>
              <v-col cols="12" sm="7">
                <v-text-field
                  v-model="pd.value"
                  dir="ltr"
                  class="sui-mono"
                  :label="$t('types.tun.addr') + ' ' + $t('commaSeparated')"
                  hide-details
                  @update:model-value="syncHostsPredefined"
                >
                  <template #append>
                    <v-btn
                      type="button"
                      icon="mdi-delete-outline"
                      variant="text"
                      size="small"
                      color="error"
                      :aria-label="$t('actions.del')"
                      @click="delHostsPredefined(idx)"
                    />
                  </template>
                </v-text-field>
              </v-col>
            </v-row>
          </div>
        </template>

        <v-row v-if="dnsServer.type === 'local'" class="mt-2">
          <v-col cols="12" sm="6" md="4">
            <v-switch
              v-model="dnsServer.prefer_go"
              color="primary"
              :label="$t('dns.local.preferGo')"
              hide-details
            />
          </v-col>
        </v-row>

        <v-row v-if="dnsServer.type === 'dhcp'" class="mt-2">
          <v-col cols="12" sm="6" md="4">
            <v-text-field
              v-model="dnsServer.interface"
              class="sui-mono"
              :label="$t('types.tun.ifName')"
              hide-details
            />
          </v-col>
        </v-row>

        <v-row v-if="dnsServer.type === 'fakeip'" class="mt-2">
          <v-col cols="12" sm="6" md="4">
            <v-text-field
              v-model="dnsServer.inet4_range"
              dir="ltr"
              class="sui-mono"
              :label="$t('dns.rule.inet4Range')"
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <v-text-field
              v-model="dnsServer.inet6_range"
              dir="ltr"
              class="sui-mono"
              :label="$t('dns.rule.inet6Range')"
              hide-details
            />
          </v-col>
        </v-row>

        <v-row v-if="dnsServer.type === 'tailscale' || dnsServer.type === 'resolved'" class="mt-2">
          <v-col v-if="dnsServer.type === 'tailscale'" cols="12" sm="6" md="4">
            <v-select
              v-model="dnsServer.endpoint"
              :label="$t('objects.endpoint')"
              :items="tsTags"
              hide-details
            />
          </v-col>
          <v-col v-if="dnsServer.type === 'resolved'" cols="12" sm="6" md="4">
            <v-select
              v-model="dnsServer.service"
              :label="$t('objects.service')"
              :items="rslvdTags"
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="6" md="4" class="d-flex align-center">
            <v-switch
              v-model="dnsServer.accept_default_resolvers"
              :label="$t('dns.rule.acceptDefault')"
              hide-details
            />
          </v-col>
        </v-row>

        <div class="d-flex flex-column ga-3 mt-4">
          <DialVue v-if="!WithoutDial.includes(dnsServer.type)" :dial="dnsServer" />
          <oTlsVue v-if="HasTls.includes(dnsServer.type)" :outbound="dnsServer" />
          <Headers v-if="HasHeaders.includes(dnsServer.type)" :data="dnsServer" />
        </div>
      </div>

      <v-divider />

      <div class="sui-modal-actions">
        <v-btn type="button" variant="text" @click="close">
          {{ $t('actions.close') }}
        </v-btn>
        <v-btn type="button" color="primary" variant="flat" @click="save">
          {{ $t('actions.save') }}
        </v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import DialVue from '@/components/Dial.vue'
import Headers from '@/components/Headers.vue'
import oTlsVue from '@/components/tls/OutTLS.vue'
import { RandomUtil } from '@/plugins/randomUtil'
import { createDnsServer, DnsTypes, type DnsServer } from '@/types/dns'
import {
  clonePlain,
  nextUniqueHostName,
  predefinedToRows,
  rowsToPredefined,
  type DnsPredefinedRow,
} from './modalUtils'

const props = withDefaults(
  defineProps<{
    visible?: boolean
    data?: string
    index?: number
    tsTags?: string[]
    rslvdTags?: string[]
  }>(),
  {
    visible: false,
    data: '',
    index: -1,
    tsTags: () => [],
    rslvdTags: () => [],
  },
)

const emit = defineEmits<{
  close: []
  save: [payload: DnsServer]
}>()

const title = ref('add')
const dnsServer = ref<DnsServer>(
  clonePlain(createDnsServer('local', { tag: 'dns-' + RandomUtil.randomSeq(3) })),
)
const hostsPredefinedRows = ref<DnsPredefinedRow[]>([])
let nextRowId = 1

const dnsTypes = Object.entries(DnsTypes).map(([key, value]) => ({ title: key, value }))
const HasServer = [
  DnsTypes.TCP,
  DnsTypes.UDP,
  DnsTypes.TLS,
  DnsTypes.QUIC,
  DnsTypes.HTTPS,
  DnsTypes.HTTP3,
]
const HasHeaders = [DnsTypes.HTTPS, DnsTypes.HTTP3]
const HasTls = [DnsTypes.TLS, DnsTypes.QUIC, DnsTypes.HTTPS, DnsTypes.HTTP3]
const WithoutDial = [DnsTypes.Hosts, DnsTypes.Tailscale, DnsTypes.FakeIP, DnsTypes.Resolved]

function hydratePredefinedRows(): void {
  hostsPredefinedRows.value = predefinedToRows(dnsServer.value?.predefined, () => nextRowId++)
}

function syncHostsPredefined(): void {
  dnsServer.value.predefined = rowsToPredefined(hostsPredefinedRows.value)
}

function updateData(): void {
  if (props.index !== -1) {
    dnsServer.value = props.data
      ? (JSON.parse(props.data) as DnsServer)
      : clonePlain(createDnsServer('local', { tag: '' }))
    title.value = 'edit'
  } else {
    dnsServer.value = clonePlain(
      createDnsServer('local', { tag: 'dns-' + RandomUtil.randomSeq(3) }),
    )
    title.value = 'add'
  }
  hydratePredefinedRows()
}

function changeType(dnsType: string): void {
  dnsServer.value = clonePlain(createDnsServer(dnsType, { tag: dnsServer.value.tag }))
  hydratePredefinedRows()
}

function close(): void {
  emit('close')
}

function save(): void {
  if (dnsServer.value.type === 'hosts') {
    syncHostsPredefined()
  }
  const payload = clonePlain(dnsServer.value)
  if (HasServer.includes(payload.type)) {
    const port = Number(payload.server_port)
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      delete payload.server_port
    } else {
      payload.server_port = port
    }
  }
  emit('save', payload)
}

function addHostsPredefined(): void {
  const name = nextUniqueHostName(hostsPredefinedRows.value)
  hostsPredefinedRows.value.push({ id: nextRowId++, name, value: '127.0.0.1,::1' })
  syncHostsPredefined()
}

function delHostsPredefined(i: number): void {
  hostsPredefinedRows.value.splice(i, 1)
  syncHostsPredefined()
}

const hostsPath = computed<string>({
  get: () => {
    if (Array.isArray(dnsServer.value.path)) {
      return dnsServer.value.path.join(', ')
    }
    return typeof dnsServer.value.path === 'string' ? dnsServer.value.path : ''
  },
  set: (v: string) => {
    const items = String(v ?? '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
    dnsServer.value.path = items.length > 0 ? items : undefined
  },
})

watch(
  () => props.visible,
  (v) => {
    if (v) {
      updateData()
    }
  },
)

watch(dnsServer, () => {
  hydratePredefinedRows()
})
</script>
