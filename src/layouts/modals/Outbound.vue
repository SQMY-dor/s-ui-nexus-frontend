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
            <v-icon icon="mdi-export" size="18" aria-hidden="true" />
          </v-avatar>
          <div class="d-flex align-center ga-2 min-w-0">
            <div class="text-subtitle-1 font-weight-semibold text-truncate">
              {{ $t('actions.' + title) + ' ' + $t('objects.outbound') }}
            </div>
            <v-chip
              v-if="props.id > 0 && outbound.tag"
              size="small"
              variant="tonal"
              color="secondary"
              class="sui-mono"
            >
              {{ outbound.tag }}
            </v-chip>
          </div>
        </div>
        <div class="d-flex align-center ga-2 flex-shrink-0">
          <JsonObjectEditor v-model="outbound" />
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

      <v-tabs v-model="tab" align-tabs="start" class="px-4">
        <v-tab value="t1">{{ $t('client.basics') }}</v-tab>
        <v-tab value="t2">{{ $t('client.external') }}</v-tab>
      </v-tabs>
      <v-divider />

      <div class="sui-modal-body">
        <v-window v-model="tab">
          <v-window-item value="t1">
            <div class="sui-section-header">
              <span>{{ $t('client.basics') }}</span>
            </div>

            <v-row>
              <v-col cols="12" sm="6" md="4">
                <v-select
                  v-model="outbound.type"
                  hide-details
                  :label="$t('type')"
                  :items="outTypeItems"
                  @update:model-value="changeType"
                />
              </v-col>
              <v-col cols="12" sm="6" md="4">
                <v-text-field
                  v-model="outbound.tag"
                  class="sui-mono"
                  :label="$t('objects.tag')"
                  hide-details
                />
              </v-col>
            </v-row>

            <v-row v-if="!NO_SERVER_TYPES.includes(outbound.type)" class="mt-2">
              <v-col cols="12" sm="6" md="4">
                <v-text-field
                  v-model="outbound.server"
                  dir="ltr"
                  class="sui-mono"
                  :label="$t('out.addr')"
                  hide-details
                />
              </v-col>
              <v-col cols="12" sm="6" md="4">
                <v-text-field
                  v-model.number="outbound.server_port"
                  :label="$t('out.port')"
                  type="number"
                  min="0"
                  hide-details
                />
              </v-col>
            </v-row>

            <div class="d-flex flex-column ga-3 mt-4">
              <Socks v-if="outbound.type === OutTypes.SOCKS" :data="outbound" />
              <Http v-if="outbound.type === OutTypes.HTTP" :data="outbound" />
              <Shadowsocks
                v-if="outbound.type === OutTypes.Shadowsocks"
                direction="out"
                :data="outbound"
              />
              <Vmess v-if="outbound.type === OutTypes.VMess" :data="outbound" />
              <Trojan v-if="outbound.type === OutTypes.Trojan" :data="outbound" />
              <Hysteria
                v-if="outbound.type === OutTypes.Hysteria"
                direction="out"
                :data="outbound"
              />
              <Naive v-if="outbound.type === OutTypes.Naive" direction="out" :data="outbound" />
              <ShadowTls v-if="outbound.type === OutTypes.ShadowTLS" :data="outbound" />
              <Vless v-if="outbound.type === OutTypes.VLESS" :data="outbound" />
              <Tuic v-if="outbound.type === OutTypes.TUIC" direction="out" :data="outbound" />
              <Hysteria2
                v-if="outbound.type === OutTypes.Hysteria2"
                direction="out"
                :data="outbound"
              />
              <AnyTls v-if="outbound.type === OutTypes.AnyTls" :data="outbound" direction="out" />
              <Tor v-if="outbound.type === OutTypes.Tor" :data="outbound" />
              <Ssh v-if="outbound.type === OutTypes.SSH" :data="outbound" />
              <Selector
                v-if="outbound.type === OutTypes.Selector"
                :data="outbound"
                :tags="props.tags"
              />
              <UrlTest
                v-if="outbound.type === OutTypes.URLTest"
                :data="outbound"
                :tags="props.tags"
              />

              <Transport v-if="Object.hasOwn(outbound, 'transport')" :data="outbound" />
              <OutTLS v-if="Object.hasOwn(outbound, 'tls')" :outbound="outbound" />
              <Multiplex
                v-if="Object.hasOwn(outbound, 'multiplex')"
                direction="out"
                :data="outbound"
              />
              <Dial v-if="!NO_DIAL_TYPES.includes(outbound.type)" :dial="outbound" />
            </div>
          </v-window-item>

          <v-window-item value="t2">
            <div class="sui-section-header">
              <span>{{ $t('tools.shareLinkConverter') }}</span>
            </div>
            <p class="text-body-2 text-medium-emphasis mb-3">
              {{ $t('tools.shareLinkSubtitle') }}
            </p>
            <v-row>
              <v-col cols="12">
                <v-text-field
                  v-model="link"
                  dir="ltr"
                  class="sui-mono"
                  :label="$t('client.external')"
                  hide-details
                  @keydown.enter="linkConvert"
                />
              </v-col>
              <v-col cols="12" class="d-flex justify-end mt-1">
                <v-btn
                  type="button"
                  color="primary"
                  variant="flat"
                  :loading="loading"
                  :disabled="!link.trim()"
                  @click="linkConvert"
                >
                  {{ $t('submit') }}
                </v-btn>
              </v-col>
            </v-row>
          </v-window-item>
        </v-window>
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
import { computed, ref, watch } from 'vue'
import Dial from '@/components/Dial.vue'
import Multiplex from '@/components/Multiplex.vue'
import AnyTls from '@/components/protocols/AnyTls.vue'
import Http from '@/components/protocols/Http.vue'
import Hysteria from '@/components/protocols/Hysteria.vue'
import Hysteria2 from '@/components/protocols/Hysteria2.vue'
import Naive from '@/components/protocols/Naive.vue'
import ShadowTls from '@/components/protocols/OutShadowTls.vue'
import Selector from '@/components/protocols/Selector.vue'
import Shadowsocks from '@/components/protocols/Shadowsocks.vue'
import Socks from '@/components/protocols/Socks.vue'
import Ssh from '@/components/protocols/Ssh.vue'
import Tor from '@/components/protocols/Tor.vue'
import Trojan from '@/components/protocols/Trojan.vue'
import Tuic from '@/components/protocols/Tuic.vue'
import UrlTest from '@/components/protocols/UrlTest.vue'
import Vless from '@/components/protocols/Vless.vue'
import Vmess from '@/components/protocols/Vmess.vue'
import OutTLS from '@/components/tls/OutTLS.vue'
import Transport from '@/components/Transport.vue'
import { HttpUtils } from '@/plugins/httputil'
import { RandomUtil } from '@/plugins/randomUtil'
import { useDataStore } from '@/store/modules/data'
import { createOutbound, OutTypes, type Outbound, type OutType } from '@/types/outbounds'
import { clonePlain } from './modalUtils'

interface Props {
  modelValue?: boolean
  visible?: boolean
  data?: string
  id?: number
  tags?: string[]
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: undefined,
  visible: false,
  data: '',
  id: 0,
  tags: () => [],
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  close: []
}>()

const NO_DIAL_TYPES: readonly OutType[] = [OutTypes.Selector, OutTypes.URLTest]
const NO_SERVER_TYPES: readonly OutType[] = [
  OutTypes.Direct,
  OutTypes.Selector,
  OutTypes.URLTest,
  OutTypes.Tor,
]
const outTypeItems = Object.entries(OutTypes).map(([title, value]) => ({ title, value }))

const dataStore = useDataStore()

const outbound = ref<Outbound>(clonePlain(createOutbound('direct', { tag: '' })))
const title = ref<'add' | 'edit'>('add')
const tab = ref('t1')
const link = ref('')
const loading = ref(false)

const isOpen = computed<boolean>(() => props.modelValue ?? props.visible)

const updateData = (id: number): void => {
  if (id > 0) {
    const parsed: Partial<Outbound> = props.data
      ? (JSON.parse(props.data) as Partial<Outbound>)
      : {}
    outbound.value = clonePlain(createOutbound(parsed.type || 'direct', parsed))
    title.value = 'edit'
  } else {
    outbound.value = clonePlain(
      createOutbound('direct', { tag: 'direct-' + RandomUtil.randomSeq(3) }),
    )
    title.value = 'add'
  }
  link.value = ''
  tab.value = 't1'
}

const changeType = (): void => {
  // Tag change only in add outbound
  const tag =
    props.id > 0 ? outbound.value.tag : outbound.value.type + '-' + RandomUtil.randomSeq(3)
  // Preserve id, tag, and server fields only for server-bearing outbound types
  const prevConfig: Partial<Outbound> = { id: outbound.value.id ?? props.id ?? 0, tag }
  if (!NO_SERVER_TYPES.includes(outbound.value.type)) {
    if (outbound.value.server !== undefined) {
      prevConfig.server = outbound.value.server
    }
    if (outbound.value.server_port !== undefined) {
      prevConfig.server_port = outbound.value.server_port
    }
  }
  outbound.value = clonePlain(createOutbound(outbound.value.type, prevConfig))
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

const saveChanges = async (): Promise<void> => {
  if (!isOpen.value || loading.value) {
    return
  }
  // check duplicate tag
  const isDuplicatedTag = dataStore.checkTag('outbound', props.id, outbound.value.tag ?? '')
  if (isDuplicatedTag) {
    return
  }

  // save data
  loading.value = true
  try {
    const success = await dataStore.save(
      'outbounds',
      props.id === 0 ? 'new' : 'edit',
      outbound.value,
    )
    if (success) {
      emit('update:modelValue', false)
      emit('close')
    }
  } finally {
    loading.value = false
  }
}

const linkConvert = async (): Promise<void> => {
  const trimmedLink = link.value.trim()
  if (!trimmedLink || loading.value) {
    return
  }
  loading.value = true
  try {
    const msg = await HttpUtils.post<Outbound>('api/linkConvert', { link: trimmedLink })
    if (msg.success && msg.obj !== null && typeof msg.obj === 'object' && !Array.isArray(msg.obj)) {
      const converted = clonePlain(msg.obj)
      if (props.id > 0) {
        converted.id = props.id
      }
      outbound.value = converted
      tab.value = 't1'
      link.value = ''
    }
  } finally {
    loading.value = false
  }
}

watch(isOpen, (open) => {
  if (open) {
    updateData(props.id)
  }
})
</script>
