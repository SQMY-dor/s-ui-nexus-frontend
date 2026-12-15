<template>
  <v-dialog
    transition="dialog-bottom-transition"
    width="100%"
    max-width="780"
    :persistent="loading"
  >
    <v-card class="sui-modal-card" :loading="loading">
      <div class="sui-modal-header">
        <div class="d-flex align-center ga-3 min-w-0">
          <v-avatar
            :color="actionMode === 'delete_bulk' ? 'error' : 'primary'"
            variant="tonal"
            size="34"
            rounded="md"
            class="flex-shrink-0"
          >
            <v-icon
              :icon="
                actionMode === 'delete_bulk'
                  ? 'mdi-delete-alert-outline'
                  : 'mdi-account-edit-outline'
              "
              size="18"
            />
          </v-avatar>
          <div class="text-subtitle-1 font-weight-semibold text-truncate">
            {{ $t('actions.editbulk') }}
          </div>
        </div>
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

      <v-divider />

      <div class="sui-modal-body">
        <div class="sui-section-header">
          <span>{{ $t('actions.action') }}</span>
        </div>

        <v-row>
          <v-col cols="12" sm="6" md="5">
            <v-select
              v-model="actionMode"
              :items="actionModes"
              :label="$t('actions.action')"
              hide-details
              @update:model-value="onActionChange"
            />
          </v-col>
        </v-row>

        <v-row v-if="actionMode === 'change_limits'" class="mt-2">
          <v-col cols="12" sm="4">
            <v-text-field
              v-model.number="editData.addDays"
              type="number"
              :label="$t('bulk.addDays')"
              :suffix="$t('date.d')"
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="4">
            <v-text-field
              v-model.number="editData.addVolume"
              type="number"
              :label="$t('bulk.addVolume')"
              :suffix="$t('stats.GB')"
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="4">
            <v-select
              v-model="editData.enable"
              :items="enableOptions"
              :label="$t('enable') + ' / ' + $t('disable')"
              clearable
              hide-details
            />
          </v-col>
        </v-row>

        <v-row
          v-if="actionMode === 'add_inbounds' || actionMode === 'remove_inbounds'"
          class="mt-2"
        >
          <v-col cols="12">
            <v-select
              v-model="editData.inboundTags"
              :items="inboundTags"
              :label="$t('client.inboundTags')"
              multiple
              chips
              hide-details
            />
          </v-col>
        </v-row>

        <v-alert
          v-if="actionMode === 'delete_bulk'"
          type="error"
          variant="tonal"
          density="compact"
          class="mt-3"
        >
          {{ $t('ui.deleteConfirm') }}
        </v-alert>

        <div class="mt-5">
          <Users :clients="clients" :data="selectedClients" />
        </div>
      </div>

      <v-divider />

      <div class="sui-modal-actions">
        <v-btn type="button" variant="text" :disabled="loading" @click="closeModal">
          {{ $t('actions.close') }}
        </v-btn>
        <v-btn
          type="button"
          :color="actionMode === 'delete_bulk' ? 'error' : 'primary'"
          variant="flat"
          :loading="loading"
          :disabled="loading || !canSubmit"
          @click="saveChanges"
        >
          {{ actionMode === 'delete_bulk' ? $t('actions.del') : $t('actions.save') }}
        </v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import Users from '@/components/Users.vue'
import { i18n } from '@/locales'
import { useDataStore } from '@/store/modules/data'
import { type Client } from '@/types/clients'
import { applyBulkClientChanges, selectTargetClients, type BulkClientEditData } from './modalUtils'

interface InboundTagOption {
  title: string
  value: number
}

const props = withDefaults(
  defineProps<{
    visible?: boolean
    clients?: Client[]
    inboundTags?: InboundTagOption[]
  }>(),
  {
    visible: false,
    clients: () => [],
    inboundTags: () => [],
  },
)

const emit = defineEmits<{
  close: []
}>()

const dataStore = useDataStore()

const loading = ref(false)
const actionMode = ref('change_limits')
const editData = ref<BulkClientEditData>({
  enable: null,
  addDays: 0,
  addVolume: 0,
  inboundTags: [],
})
const selectedClients = ref<{ model: string; values: (string | number)[] }>({
  model: 'none',
  values: [],
})

const actionModes = computed(() => [
  { title: i18n.global.t('bulk.changeLimits'), value: 'change_limits' },
  { title: i18n.global.t('bulk.addInbounds'), value: 'add_inbounds' },
  { title: i18n.global.t('bulk.removeInbounds'), value: 'remove_inbounds' },
  { title: i18n.global.t('actions.delbulk'), value: 'delete_bulk' },
])

const enableOptions = computed(() => [
  { title: i18n.global.t('enable'), value: true },
  { title: i18n.global.t('disable'), value: false },
])

const targetClients = computed<Client[]>(() =>
  selectTargetClients<Client>(props.clients, selectedClients.value),
)

const canSubmit = computed<boolean>(() => {
  if (targetClients.value.length === 0) {
    return false
  }
  if (
    (actionMode.value === 'add_inbounds' || actionMode.value === 'remove_inbounds') &&
    editData.value.inboundTags.length === 0
  ) {
    return false
  }
  return true
})

function onActionChange(): void {
  editData.value.inboundTags = []
}

function closeModal(): void {
  if (loading.value) {
    return
  }
  emit('close')
}

async function saveChanges(): Promise<void> {
  if (!props.visible || loading.value || !canSubmit.value) {
    return
  }
  loading.value = true
  try {
    if (actionMode.value === 'delete_bulk') {
      const ids = targetClients.value
        .map((c) => c.id)
        .filter((id): id is number => typeof id === 'number')
      const success = await dataStore.save('clients', 'delbulk', ids)
      if (success) {
        emit('close')
      }
      return
    }
    const updatedClients = applyBulkClientChanges(
      targetClients.value,
      actionMode.value,
      editData.value,
    )
    const success = await dataStore.save('clients', 'editbulk', updatedClients)
    if (success) {
      emit('close')
    }
  } finally {
    loading.value = false
  }
}

watch(
  () => props.visible,
  (newVal) => {
    if (newVal) {
      actionMode.value = 'change_limits'
      editData.value = { enable: null, addDays: 0, addVolume: 0, inboundTags: [] }
      selectedClients.value = { model: 'none', values: [] }
    }
  },
)
</script>
