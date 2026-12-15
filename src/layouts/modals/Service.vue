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
            <v-icon icon="mdi-cog-outline" size="18" aria-hidden="true" />
          </v-avatar>
          <div class="text-subtitle-1 font-weight-semibold text-truncate">
            {{ $t('actions.' + title) + ' ' + $t('objects.service') }}
          </div>
        </div>
        <div class="d-flex align-center ga-2 flex-shrink-0">
          <JsonObjectEditor v-model="srv" />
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

      <div class="sui-modal-body">
        <div class="sui-section-header">
          <span>{{ $t('client.basics') }}</span>
        </div>

        <v-row class="mb-3">
          <v-col cols="12" sm="6" md="4">
            <v-select
              v-model="srv.type"
              hide-details
              :label="$t('type')"
              :items="srvTypeItems"
              @update:model-value="changeType"
            />
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <v-text-field
              v-model="srv.tag"
              class="sui-mono"
              :label="$t('objects.tag')"
              hide-details
            />
          </v-col>
        </v-row>

        <div class="d-flex flex-column ga-3">
          <Listen :data="srv" :in-tags="props.inTags" />
          <Derp
            v-if="srv.type === SrvTypes.DERP"
            :data="derpSrv"
            :in-tags="props.inTags"
            :ts-tags="props.tsTags"
          />
          <SSMapi v-if="srv.type === SrvTypes.SSMAPI" :data="ssmapiSrv" :ss-tags="props.ssTags" />
          <Ocm v-if="srv.type === SrvTypes.OCM" :data="ocmSrv" />
          <Ccm v-if="srv.type === SrvTypes.CCM" :data="ccmSrv" />
          <InTLS
            v-if="HAS_TLS_TYPES.includes(srv.type)"
            :inbound="srv"
            :tls-configs="props.tlsConfigs"
            :tls_id="srv.tls_id"
          />
        </div>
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
import Listen from '@/components/Listen.vue'
import Ccm from '@/components/services/Ccm.vue'
import Derp from '@/components/services/Derp.vue'
import Ocm from '@/components/services/Ocm.vue'
import SSMapi from '@/components/services/SSMAPI.vue'
import InTLS from '@/components/tls/InTLS.vue'
import { RandomUtil } from '@/plugins/randomUtil'
import { useDataStore } from '@/store/modules/data'
import {
  createSrv,
  SrvTypes,
  type CCM,
  type DERP,
  type OCM,
  type Srv,
  type SrvType,
  type SSMAPI,
} from '@/types/services'
import { clonePlain } from './modalUtils'

interface Props {
  modelValue?: boolean
  visible?: boolean
  data?: string
  id?: number
  inTags?: string[]
  tsTags?: string[]
  ssTags?: string[]
  tlsConfigs?: { id: number; name: string }[]
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: undefined,
  visible: false,
  data: '',
  id: 0,
  inTags: () => [],
  tsTags: () => [],
  ssTags: () => [],
  tlsConfigs: () => [],
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  close: []
}>()

const HAS_TLS_TYPES: readonly SrvType[] = [
  SrvTypes.DERP,
  SrvTypes.SSMAPI,
  SrvTypes.OCM,
  SrvTypes.CCM,
]
const srvTypeItems = Object.entries(SrvTypes).map(([title, value]) => ({ title, value }))

const dataStore = useDataStore()

const srv = ref<Srv>(clonePlain(createSrv('derp', { tag: '' })))
const title = ref<'add' | 'edit'>('add')
const loading = ref(false)

const isOpen = computed<boolean>(() => props.modelValue ?? props.visible)
const derpSrv = computed<DERP>(() => srv.value as DERP)
const ssmapiSrv = computed<SSMAPI>(() => srv.value as SSMAPI)
const ocmSrv = computed<OCM>(() => srv.value as OCM)
const ccmSrv = computed<CCM>(() => srv.value as CCM)

const updateData = (id: number): void => {
  if (id > 0) {
    const parsed: Partial<Srv> = props.data ? (JSON.parse(props.data) as Partial<Srv>) : {}
    srv.value = clonePlain(createSrv(parsed.type || 'derp', parsed))
    title.value = 'edit'
  } else {
    const port = RandomUtil.randomIntRange(10000, 60000)
    srv.value = clonePlain(
      createSrv('derp', {
        tag: 'derp-' + RandomUtil.randomSeq(3),
        listen: '::',
        listen_port: port,
      }),
    )
    title.value = 'add'
  }
}

const changeType = (): void => {
  // Tag change only in add service
  const tag = props.id > 0 ? srv.value.tag : srv.value.type + '-' + RandomUtil.randomSeq(3)
  // Use previous data
  const prevConfig: Partial<Srv> = {
    id: srv.value.id ?? props.id ?? 0,
    tag,
    listen: srv.value.listen,
    listen_port: srv.value.listen_port,
  }
  srv.value = clonePlain(createSrv(srv.value.type, prevConfig))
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
  const isDuplicatedTag = dataStore.checkTag(
    'service',
    srv.value.id ?? props.id ?? 0,
    srv.value.tag,
  )
  if (isDuplicatedTag) {
    return
  }

  // save data
  loading.value = true
  try {
    const success = await dataStore.save('services', props.id === 0 ? 'new' : 'edit', srv.value)
    if (success) {
      emit('update:modelValue', false)
      emit('close')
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
