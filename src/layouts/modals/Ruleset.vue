<template>
  <v-dialog
    transition="dialog-bottom-transition"
    width="100%"
    max-width="680"
    :model-value="isOpen"
    @update:model-value="onDialogUpdate"
  >
    <v-card class="sui-modal-card">
      <div class="sui-modal-header">
        <div class="d-flex align-center ga-3 min-w-0">
          <v-avatar color="primary" variant="tonal" size="34" rounded="md" class="flex-shrink-0">
            <v-icon icon="mdi-playlist-check" size="18" aria-hidden="true" />
          </v-avatar>
          <div class="text-subtitle-1 font-weight-semibold text-truncate">
            {{ $t('actions.' + title) + ' ' + $t('objects.ruleset') }}
          </div>
        </div>
        <v-btn
          type="button"
          icon="mdi-close"
          variant="text"
          size="small"
          :aria-label="$t('actions.close')"
          @click="closeModal"
        />
      </div>

      <v-divider />

      <div class="sui-modal-body">
        <v-row>
          <v-col cols="12" sm="4">
            <v-select
              v-model="ruleSet.type"
              hide-details
              :label="$t('type')"
              :items="rulesetTypeItems"
              @update:model-value="updateType"
            />
          </v-col>
          <v-col cols="12" sm="4">
            <v-text-field
              v-model="ruleSet.tag"
              class="sui-mono"
              :label="$t('objects.tag')"
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="4">
            <v-select
              v-model="ruleSet.format"
              hide-details
              :label="$t('ruleset.format')"
              :items="['source', 'binary']"
            />
          </v-col>
        </v-row>

        <v-row v-if="ruleSet.type === 'local'" class="mt-2">
          <v-col cols="12">
            <v-text-field
              v-model="ruleSet.path"
              dir="ltr"
              class="sui-mono"
              :label="$t('transport.path')"
              hide-details
            />
          </v-col>
        </v-row>
        <v-row v-else class="mt-2">
          <v-col cols="12">
            <v-text-field
              v-model="ruleSet.url"
              dir="ltr"
              class="sui-mono"
              label="URL"
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="6">
            <v-select
              v-model="ruleSet.download_detour"
              hide-details
              :label="$t('objects.outbound')"
              :items="props.outTags"
              clearable
              @click:clear="delete ruleSet.download_detour"
            />
          </v-col>
          <v-col cols="12" sm="6">
            <v-text-field
              v-model.number="updateIntervals"
              :suffix="$t('date.d')"
              type="number"
              min="0"
              :label="$t('ruleset.interval')"
              hide-details
            />
          </v-col>
        </v-row>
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
import { useI18n } from 'vue-i18n'
import { RandomUtil } from '@/plugins/randomUtil'
import { type ruleset } from '@/types/rules'
import { clonePlain } from './modalUtils'

interface Props {
  modelValue?: boolean
  visible?: boolean
  data?: string
  index?: number
  outTags?: string[]
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: undefined,
  visible: false,
  data: '',
  index: -1,
  outTags: () => [],
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  close: []
  save: [data: ruleset]
}>()

const { t } = useI18n()

const title = ref<'add' | 'edit'>('add')
const loading = ref(false)
const ruleSet = ref<ruleset>({ type: 'local', tag: '', format: 'binary' })

const isOpen = computed<boolean>(() => props.modelValue ?? props.visible)

const rulesetTypeItems = computed(() => [
  { title: t('ruleset.local'), value: 'local' as const },
  { title: t('ruleset.remote'), value: 'remote' as const },
])

const updateIntervals = computed<number>({
  get: (): number => {
    if (ruleSet.value.update_interval === undefined) {
      return 0
    }
    const parsed = Number.parseInt(String(ruleSet.value.update_interval).replace('d', ''), 10)
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
  },
  set: (v: number): void => {
    const parsed = Number(v)
    ruleSet.value.update_interval =
      Number.isFinite(parsed) && parsed > 0 ? `${Math.floor(parsed)}d` : undefined
  },
})

const updateData = (): void => {
  if (props.index !== -1) {
    title.value = 'edit'
    ruleSet.value = props.data
      ? (JSON.parse(props.data) as ruleset)
      : { type: 'local', tag: '', format: 'binary' }
  } else {
    title.value = 'add'
    ruleSet.value = { type: 'local', tag: 'rs-' + RandomUtil.randomSeq(3), format: 'binary' }
  }
}

const updateType = (type: string): void => {
  if (type === 'local') {
    delete ruleSet.value.url
    delete ruleSet.value.download_detour
    delete ruleSet.value.update_interval
  } else {
    delete ruleSet.value.path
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
    emit('save', clonePlain(ruleSet.value))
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
