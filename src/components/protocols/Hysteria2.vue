<template>
  <v-card subtitle="Hysteria2">
    <v-row>
      <v-col v-if="direction === 'in'" cols="12" sm="6" md="4">
        <v-switch
          v-model="model.ignore_client_bandwidth"
          color="primary"
          :label="$t('types.hy.ignoreBw')"
          hide-details
        />
      </v-col>
      <v-col v-if="!model.ignore_client_bandwidth" cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="upMbps"
          :label="$t('stats.upload')"
          hide-details
          type="number"
          :suffix="$t('stats.Mbps')"
          min="0"
        />
      </v-col>
      <v-col v-if="!model.ignore_client_bandwidth" cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="downMbps"
          :label="$t('stats.download')"
          hide-details
          type="number"
          :suffix="$t('stats.Mbps')"
          min="0"
        />
      </v-col>
    </v-row>
    <v-row>
      <v-col v-if="model.obfs !== undefined" cols="12" sm="6" md="4">
        <v-text-field
          v-model="model.obfs.password"
          :label="$t('types.hy.obfs')"
          :type="showObfs ? 'text' : 'password'"
          hide-details
        >
          <template #append-inner>
            <v-btn
              type="button"
              :icon="showObfs ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
              variant="text"
              size="x-small"
              :aria-label="showObfs ? $t('ui.hidePassword') : $t('ui.showPassword')"
              :aria-pressed="showObfs"
              @click="showObfs = !showObfs"
            />
          </template>
        </v-text-field>
      </v-col>
    </v-row>
    <template v-if="direction === 'in'">
      <v-card v-if="model.masquerade !== undefined" subtitle="Hysteria2 Masquerade">
        <v-row>
          <v-col cols="12" sm="6" md="4">
            <v-select
              v-model="masqueradeType"
              hide-details
              :label="$t('type')"
              :items="masqTypes"
            />
          </v-col>
          <v-col v-if="masqueradeType === ''" cols="12" sm="8">
            <v-text-field
              v-model="masqueradeString"
              label="HTTP3 server on auth fails"
              placeholder="file:///var/www | http://127.0.0.1:8080"
              hide-details
            />
          </v-col>
          <v-col v-if="masqueradeType === 'file' && masqueradeObj" cols="12" sm="8">
            <v-text-field
              v-model="masqueradeObj.directory"
              label="File server root directory"
              placeholder="/var/www"
              hide-details
            />
          </v-col>
          <v-col v-if="masqueradeType === 'string' && masqueradeObj" cols="12" sm="6" md="4">
            <v-text-field
              v-model.number="masqueradeObj.status_code"
              label="HTTP Code"
              type="number"
              min="100"
              max="599"
              hide-details
            />
          </v-col>
        </v-row>
        <v-row v-if="masqueradeType === 'proxy' && masqueradeObj">
          <v-col cols="12" sm="6">
            <v-text-field
              v-model="masqueradeUrl"
              label="Target URL"
              placeholder="http://example.com:8080"
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <v-switch
              v-model="masqueradeRewriteHost"
              label="Rewrite Host"
              color="primary"
              hide-details
            />
          </v-col>
        </v-row>
        <template v-if="masqueradeType === 'string' && masqueradeObj">
          <v-row>
            <v-col cols="12" sm="8">
              <v-text-field v-model="masqueradeObj.content" label="Content" hide-details />
            </v-col>
          </v-row>
          <Headers :data="masqueradeObj" />
        </template>
      </v-card>
    </template>
    <template v-else>
      <v-row>
        <v-col cols="12" sm="6" md="4">
          <v-text-field
            v-model="model.password"
            :label="$t('types.pw')"
            :type="showPassword ? 'text' : 'password'"
            hide-details
          >
            <template #append-inner>
              <v-btn
                type="button"
                :icon="showPassword ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
                variant="text"
                size="x-small"
                :aria-label="showPassword ? $t('ui.hidePassword') : $t('ui.showPassword')"
                :aria-pressed="showPassword"
                @click="showPassword = !showPassword"
              />
            </template>
          </v-text-field>
        </v-col>
        <v-col cols="12" sm="6" md="4">
          <Network :data="model" />
        </v-col>
        <v-col v-if="optionMPort" cols="12" sm="8">
          <v-text-field
            v-model="serverPorts"
            :label="$t('rule.portRange') + ' ' + $t('commaSeparated')"
          />
        </v-col>
        <v-col v-if="optionMPort" cols="12" sm="6" md="4">
          <v-text-field
            v-model.number="hopInterval"
            :label="$t('ruleset.interval')"
            type="number"
            min="0"
            :suffix="$t('date.s')"
          />
        </v-col>
      </v-row>
    </template>
    <v-card-actions>
      <v-spacer />
      <v-menu v-model="menu" :close-on-content-click="false" location="start">
        <template #activator="{ props: activatorProps }">
          <v-btn type="button" v-bind="activatorProps" variant="tonal">
            {{ $t('types.hy.hy2Options') }}
          </v-btn>
        </template>
        <v-card>
          <v-list>
            <v-list-item>
              <v-switch
                v-model="optionObfs"
                color="primary"
                :label="$t('types.hy.obfs')"
                hide-details
              />
            </v-list-item>
            <template v-if="direction === 'in'">
              <v-list-item>
                <v-switch v-model="optionMasq" color="primary" label="Masquerade" hide-details />
              </v-list-item>
            </template>
            <template v-else>
              <v-list-item>
                <v-switch
                  v-model="optionMPort"
                  color="primary"
                  :label="$t('rule.portRange')"
                  hide-details
                />
              </v-list-item>
            </template>
          </v-list>
        </v-card>
      </v-menu>
    </v-card-actions>
  </v-card>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import Headers from '@/components/Headers.vue'
import Network from '@/components/Network.vue'
import { type Inbound } from '@/types/inbounds'
import { type Outbound } from '@/types/outbounds'
import { formatDuration, parseDuration } from '../helpers'

interface Hysteria2MasqueradeConfig {
  type: string
  directory?: string
  url?: string
  rewrite_host?: boolean
  status_code?: number
  headers?: Record<string, string>
  content?: string
}

interface Hysteria2Model {
  up_mbps?: number
  down_mbps?: number
  obfs?: {
    type?: 'salamander'
    password: string
  }
  ignore_client_bandwidth?: boolean
  masquerade?: string | Hysteria2MasqueradeConfig
  password?: string
  network?: 'udp' | 'tcp'
  server_ports?: string[]
  hop_interval?: string
}

const props = defineProps<{
  data?: Inbound | Outbound | Hysteria2Model
  direction?: 'in' | 'out' | string
}>()

const { t } = useI18n()

const model = computed<Hysteria2Model>(() => (props.data ?? {}) as Hysteria2Model)
const menu = ref(false)
const showObfs = ref(false)
const showPassword = ref(false)

const masqTypes = computed(() => [
  { title: t('rule.simple'), value: '' },
  { title: 'File server', value: 'file' },
  { title: 'Reverse Proxy', value: 'proxy' },
  { title: 'Fixed response', value: 'string' },
])

const masqueradeObj = computed<Hysteria2MasqueradeConfig | null>(() => {
  const m = model.value.masquerade
  return m && typeof m === 'object' ? m : null
})

const masqueradeString = computed<string>({
  get() {
    return typeof model.value.masquerade === 'string' ? model.value.masquerade : ''
  },
  set(v: string) {
    if (!props.data) {
      return
    }
    model.value.masquerade = v
  },
})

const masqueradeUrl = computed<string>({
  get() {
    return masqueradeObj.value?.url ?? ''
  },
  set(v: string) {
    if (!masqueradeObj.value) {
      return
    }
    masqueradeObj.value.url = v
  },
})

const masqueradeRewriteHost = computed<boolean>({
  get() {
    return Boolean(masqueradeObj.value?.rewrite_host)
  },
  set(v: boolean) {
    if (!masqueradeObj.value) {
      return
    }
    masqueradeObj.value.rewrite_host = v
  },
})

const downMbps = computed<number>({
  get() {
    return model.value.down_mbps ?? 0
  },
  set(v: number | string) {
    if (!props.data) {
      return
    }
    const n = typeof v === 'number' ? v : Number(v)
    model.value.down_mbps = Number.isFinite(n) && n > 0 ? n : undefined
  },
})

const upMbps = computed<number>({
  get() {
    return model.value.up_mbps ?? 0
  },
  set(v: number | string) {
    if (!props.data) {
      return
    }
    const n = typeof v === 'number' ? v : Number(v)
    model.value.up_mbps = Number.isFinite(n) && n > 0 ? n : undefined
  },
})

const serverPorts = computed<string>({
  get() {
    return model.value.server_ports?.join(',') ?? ''
  },
  set(v: string) {
    if (!props.data) {
      return
    }
    model.value.server_ports = v.length > 0 ? v.split(',') : []
  },
})

const masqueradeType = computed<string>({
  get() {
    const m = model.value.masquerade
    return m && typeof m === 'object' ? (m.type ?? '') : ''
  },
  set(v: string) {
    if (!props.data) {
      return
    }
    if (v === '') {
      model.value.masquerade = ''
    } else {
      model.value.masquerade = { type: v }
    }
  },
})

const hopInterval = computed<number>({
  get() {
    return parseDuration(model.value.hop_interval, 's', 0)
  },
  set(v: number | string) {
    if (!props.data) {
      return
    }
    model.value.hop_interval = formatDuration(v, 's', 1)
  },
})

const optionObfs = computed<boolean>({
  get() {
    return model.value.obfs !== undefined
  },
  set(v: boolean) {
    if (!props.data) {
      return
    }
    model.value.obfs = v ? { type: 'salamander', password: '' } : undefined
  },
})

const optionMasq = computed<boolean>({
  get() {
    return model.value.masquerade !== undefined
  },
  set(v: boolean) {
    if (!props.data) {
      return
    }
    model.value.masquerade = v ? '' : undefined
  },
})

const optionMPort = computed<boolean>({
  get() {
    return model.value.server_ports !== undefined
  },
  set(v: boolean) {
    if (!props.data) {
      return
    }
    model.value.server_ports = v ? [] : undefined
  },
})
</script>
