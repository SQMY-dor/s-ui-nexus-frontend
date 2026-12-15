<!-- Ported from shenaba/2s-ui (GPL-3.0), adapted for s-ui-nexus. -->
<template>
  <v-dialog
    transition="dialog-bottom-transition"
    width="100%"
    max-width="600"
    :persistent="adopting"
    :model-value="isOpen"
    @update:model-value="onDialogUpdate"
  >
    <v-card class="sui-modal-card" :loading="loading">
      <div class="sui-modal-header">
        <div class="d-flex align-center ga-3 min-w-0">
          <v-avatar color="primary" variant="tonal" size="34" rounded="md" class="flex-shrink-0">
            <v-icon icon="mdi-import" size="18" aria-hidden="true" />
          </v-avatar>
          <div class="text-subtitle-1 font-weight-semibold text-truncate">
            {{ $t('node.inboundsTitle', { name: props.nodeName }) }}
          </div>
        </div>
        <v-btn
          type="button"
          icon="mdi-close"
          variant="text"
          size="small"
          :disabled="adopting"
          :aria-label="$t('actions.close')"
          @click="closeModal"
        />
      </div>

      <v-divider />

      <div class="sui-modal-body">
        <p class="text-body-2 text-medium-emphasis mb-3">
          {{ $t('node.adoptHint') }}
        </p>

        <v-alert v-if="loadError" type="error" variant="tonal" density="compact">
          {{ loadError }}
        </v-alert>

        <div
          v-else-if="!loading && inbounds.length === 0"
          class="sui-empty-box text-center text-medium-emphasis pa-6"
        >
          {{ $t('node.noRemoteInbounds') }}
        </div>

        <div v-else class="sui-inbound-list">
          <v-list density="compact" bg-color="transparent">
            <v-list-item
              v-for="ib in inbounds"
              :key="ib.tag"
              :disabled="ib.adopted"
              @click="toggle(ib)"
            >
              <template #prepend>
                <v-checkbox-btn
                  :model-value="ib.adopted || selected.includes(ib.tag)"
                  :disabled="ib.adopted"
                  @click.stop="toggle(ib)"
                />
              </template>
              <v-list-item-title dir="ltr" class="sui-mono text-body-2">
                {{ ib.tag }}
              </v-list-item-title>
              <v-list-item-subtitle class="text-caption">
                {{ ib.type }}
                <template v-if="!ib.adopted && !ib.takesUsers">
                  · {{ $t('node.noUsers') }}
                </template>
              </v-list-item-subtitle>
              <template #append>
                <v-chip v-if="ib.adopted" color="success" size="small" variant="outlined">
                  {{ $t('node.adopted') }}
                </v-chip>
                <v-chip
                  v-else-if="localTags.includes(ib.tag)"
                  color="warning"
                  size="small"
                  variant="outlined"
                >
                  {{ $t('node.tagConflict') }}
                </v-chip>
              </template>
            </v-list-item>
          </v-list>
        </div>

        <!-- The clients picker of the inbound drawer, offered only while a
             selected inbound can carry users; "none" = import only. -->
        <div v-if="!loading && assignable" class="mt-4">
          <Users :clients="pickerClients" :data="initUsers" />
          <div v-if="incomplete" class="text-caption text-error mt-1">
            {{ $t('node.pickClients') }}
          </div>
        </div>
      </div>

      <v-divider />

      <div class="sui-modal-actions">
        <v-btn
          type="button"
          variant="text"
          prepend-icon="mdi-refresh"
          :loading="loading"
          @click="load"
        >
          {{ $t('node.refresh') }}
        </v-btn>
        <v-spacer />
        <v-btn type="button" variant="text" :disabled="adopting" @click="closeModal">
          {{ $t('actions.close') }}
        </v-btn>
        <v-btn
          type="button"
          color="primary"
          variant="flat"
          :loading="adopting"
          :disabled="adopting || selected.length === 0 || (assignable && incomplete)"
          @click="adopt"
        >
          <span>{{ $t('node.adopt') }}</span>
          <span class="sui-num ms-1">({{ selected.length }})</span>
        </v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import Users from '@/components/Users.vue'
import { type RemoteInbound } from '@/plugins/cluster'
import { HttpUtils } from '@/plugins/httputil'
import {
  bindableClients,
  initUsersIncomplete,
  resolveInitUsers,
  type InitUsersModel,
} from '@/plugins/inbounds'
import { useDataStore } from '@/store/modules/data'
import { type Client } from '@/types/clients'

interface Props {
  modelValue?: boolean
  visible?: boolean
  nodeId: number
  nodeName: string
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: undefined,
  visible: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  close: []
}>()

interface InitUsersSelection {
  model: InitUsersModel
  values: (string | number)[]
}

const dataStore = useDataStore()

const inbounds = ref<RemoteInbound[]>([])
const selected = ref<string[]>([])
const loading = ref(false)
const adopting = ref(false)
const loadError = ref('')
let loadSeq = 0

// Same shape the inbound drawer's Users picker edits (none/all/group/client).
const initUsers = ref<InitUsersSelection>({ model: 'none', values: [] })

const isOpen = computed<boolean>(() => props.modelValue ?? props.visible)

// @cluster clients belong to an upstream master and are never bound here.
const pickerClients = computed<(Client & { id: number })[]>(() =>
  bindableClients(
    dataStore.clients.filter((c): c is Client & { id: number } => typeof c.id === 'number'),
  ),
)

const assignable = computed<boolean>(() =>
  inbounds.value.some((ib) => !ib.adopted && ib.takesUsers && selected.value.includes(ib.tag)),
)

const incomplete = computed<boolean>(() =>
  initUsersIncomplete(initUsers.value.model, initUsers.value.values),
)

// Tags are globally unique on the master: adopting a tag held locally or by another node fails.
const localTags = computed<string[]>(() =>
  dataStore.inbounds.filter((i) => i.node_id !== props.nodeId).map((i) => i.tag),
)

const closeModal = (): void => {
  if (adopting.value) {
    return
  }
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

const toggle = (ib: RemoteInbound): void => {
  if (ib.adopted) {
    return
  }
  const index = selected.value.indexOf(ib.tag)
  if (index >= 0) {
    selected.value.splice(index, 1)
  } else {
    selected.value.push(ib.tag)
  }
}

const load = async (): Promise<void> => {
  if (!props.nodeId) {
    return
  }
  const seq = ++loadSeq
  loading.value = true
  loadError.value = ''
  selected.value = []
  initUsers.value = { model: 'none', values: [] }
  try {
    const msg = await HttpUtils.get<RemoteInbound[]>(
      'api/nodeInbounds',
      { id: props.nodeId },
      { timeout: 60000 },
    )
    if (seq !== loadSeq || !isOpen.value) {
      return
    }
    if (msg.success) {
      inbounds.value = Array.isArray(msg.obj) ? msg.obj : []
    } else {
      inbounds.value = []
      loadError.value = msg.msg
    }
  } finally {
    if (seq === loadSeq) {
      loading.value = false
    }
  }
}

const adopt = async (): Promise<void> => {
  if (adopting.value || selected.value.length === 0 || (assignable.value && incomplete.value)) {
    return
  }
  adopting.value = true
  try {
    // Same comma-separated field api/save takes for a new local inbound; empty
    // means import only.
    const ids = assignable.value
      ? resolveInitUsers(initUsers.value.model, initUsers.value.values, pickerClients.value)
      : []
    const msg = await HttpUtils.post(
      'api/adoptInbounds',
      {
        id: props.nodeId,
        tags: JSON.stringify(selected.value),
        initUsers: ids.join(','),
      },
      { timeout: 60000 },
    )
    if (msg.success) {
      dataStore.lastLoad = 0
      await dataStore.loadData()
      emit('update:modelValue', false)
      emit('close')
    }
  } finally {
    adopting.value = false
  }
}

watch(
  isOpen,
  (open) => {
    if (open) {
      inbounds.value = []
      void load()
    } else {
      loadSeq++
      loading.value = false
    }
  },
  { immediate: true },
)
</script>

<style scoped>
.sui-inbound-list,
.sui-empty-box {
  border: 1px solid var(--sui-hairline);
  border-radius: var(--sui-radius-md);
  background-color: rgb(var(--v-theme-surface-light));
}
</style>
