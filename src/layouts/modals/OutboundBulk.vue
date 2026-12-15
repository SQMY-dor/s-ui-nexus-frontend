<template>
  <v-dialog
    transition="dialog-bottom-transition"
    width="100%"
    max-width="840"
    :persistent="loading"
    :model-value="isOpen"
    @update:model-value="onDialogUpdate"
  >
    <v-card class="sui-modal-card" :loading="loading">
      <div class="sui-modal-header">
        <div class="d-flex align-center ga-3 min-w-0">
          <v-avatar color="primary" variant="tonal" size="34" rounded="md" class="flex-shrink-0">
            <v-icon icon="mdi-playlist-plus" size="18" aria-hidden="true" />
          </v-avatar>
          <div class="d-flex align-center ga-2 min-w-0">
            <div class="text-subtitle-1 font-weight-semibold text-truncate">
              {{ $t('actions.addbulk') }} {{ $t('objects.outbound') }}
            </div>
            <v-chip
              v-if="outbounds.length > 0"
              size="small"
              variant="tonal"
              color="primary"
              class="sui-num"
            >
              {{ outbounds.length }}
            </v-chip>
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
        <template v-if="outbounds.length === 0">
          <p class="text-body-2 text-medium-emphasis mb-3">
            {{ $t('tools.subscriptionSubtitle') }}
          </p>
          <v-row>
            <v-col cols="12">
              <v-text-field
                v-model="link"
                dir="ltr"
                class="sui-mono"
                :label="$t('client.sub')"
                placeholder="http[s]://<domain>[:]<port>/<path>"
                hide-details
                @keydown.enter="linkCheck"
              />
            </v-col>
            <v-col cols="12" class="d-flex align-center justify-space-between flex-wrap ga-2 mt-1">
              <v-checkbox
                v-model="addUrlTest"
                :label="$t('out.addUrlTest')"
                density="compact"
                hide-details
              />
              <v-btn
                type="button"
                color="primary"
                variant="flat"
                :loading="loading"
                :disabled="!link.trim()"
                @click="linkCheck"
              >
                {{ $t('submit') }}
              </v-btn>
            </v-col>
          </v-row>
        </template>

        <div v-else class="sui-table-wrap sui-preview-table">
          <v-data-table
            :items="outbounds"
            :loading="loading"
            :items-per-page="0"
            hide-default-footer
            density="compact"
            :headers="tableHeaders"
          >
            <template #[`item.check`]="{ index }">
              <v-icon
                v-if="outChecks[index] === 1"
                color="success"
                icon="mdi-check-circle-outline"
                size="18"
                aria-hidden="true"
              />
              <v-icon
                v-else-if="outChecks[index] === 2"
                color="error"
                icon="mdi-close-circle-outline"
                size="18"
                aria-hidden="true"
              />
              <v-progress-circular
                v-else-if="outChecks[index] === 3"
                indeterminate
                size="18"
                width="2"
                color="primary"
              />
              <v-icon
                v-else
                icon="mdi-circle-outline"
                size="16"
                class="text-medium-emphasis"
                aria-hidden="true"
              />
            </template>
            <template #[`item.type`]="{ item }">
              <v-chip size="small" variant="tonal" color="secondary">{{ item.type }}</v-chip>
            </template>
            <template #[`item.tag`]="{ item }">
              <span class="sui-mono text-caption">{{ item.tag }}</span>
            </template>
            <template #[`item.tls`]="{ item }">
              <span class="text-caption">
                {{
                  Object.hasOwn(item, 'tls') ? $t(item.tls?.enabled ? 'enable' : 'disable') : '-'
                }}
              </span>
            </template>
            <template #[`item.server`]="{ item }">
              <span class="sui-mono text-caption" dir="ltr">
                {{ item.server }}{{ item.server_port ? ':' + item.server_port : '' }}
              </span>
            </template>
          </v-data-table>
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
          :disabled="loading || outbounds.length === 0"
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
import { useI18n } from 'vue-i18n'
import { HttpUtils } from '@/plugins/httputil'
import { RandomUtil } from '@/plugins/randomUtil'
import { useDataStore } from '@/store/modules/data'
import { createOutbound, type Outbound } from '@/types/outbounds'
import { clonePlain, deduplicateTag } from './modalUtils'

interface Props {
  modelValue?: boolean
  visible?: boolean
  outboundTags?: string[]
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: undefined,
  visible: false,
  outboundTags: () => [],
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  close: []
}>()

const { t } = useI18n()
const dataStore = useDataStore()

const loading = ref(false)
const link = ref('')
const outbounds = ref<Outbound[]>([])
const outChecks = ref<number[]>([])
const addUrlTest = ref(false)
const generatedUrlTestIndex = ref(-1)

const isOpen = computed<boolean>(() => props.modelValue ?? props.visible)

const tableHeaders = computed(() => [
  { value: 'check', width: 48 },
  { title: t('type'), value: 'type' },
  { title: t('objects.tag'), value: 'tag' },
  { title: t('out.addr'), value: 'server' },
  { title: t('objects.tls'), value: 'tls' },
])

const resetData = (): void => {
  outbounds.value = []
  outChecks.value = []
  link.value = ''
  addUrlTest.value = false
  generatedUrlTestIndex.value = -1
  loading.value = false
}

const closeModal = (): void => {
  if (loading.value) {
    return
  }
  resetData()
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

const linkCheck = async (): Promise<void> => {
  if (loading.value || !link.value.trim()) {
    return
  }
  loading.value = true
  outbounds.value = []
  outChecks.value = []
  generatedUrlTestIndex.value = -1
  try {
    const msg = await HttpUtils.post<unknown[]>('api/subConvert', { link: link.value.trim() })
    if (msg.success && Array.isArray(msg.obj) && msg.obj.length > 0) {
      const usedTags = new Set<string>(
        [
          ...(Array.isArray(props.outboundTags) ? props.outboundTags : []),
          ...dataStore.outbounds.map((o) => String(o.tag ?? '').trim()),
          ...dataStore.endpoints.map((e) => String(e.tag ?? '').trim()),
        ].filter(Boolean),
      )

      msg.obj.forEach((raw) => {
        const record: Partial<Outbound> =
          raw !== null && typeof raw === 'object' && !Array.isArray(raw)
            ? clonePlain(raw as Partial<Outbound>)
            : {}
        const typeStr = typeof record.type === 'string' && record.type ? record.type : 'outbound'
        record.tag = deduplicateTag(String(record.tag ?? ''), typeStr, usedTags)
        outbounds.value.push(clonePlain(createOutbound(typeStr, record)))
        outChecks.value.push(0)
      })
      if (addUrlTest.value && outbounds.value.length > 0) {
        const urlTestTag = deduplicateTag('urltest-' + RandomUtil.randomSeq(3), 'urltest', usedTags)
        const memberTags = outbounds.value
          .map((o) => String(o.tag ?? ''))
          .filter((tag) => tag.length > 0)
        generatedUrlTestIndex.value = outbounds.value.length
        outbounds.value.push(
          clonePlain(
            createOutbound('urltest', {
              tag: urlTestTag,
              outbounds: memberTags,
              interrupt_exist_connections: false,
              interval: '30s',
            }),
          ),
        )
        outChecks.value.push(0)
      }
    }
  } finally {
    loading.value = false
  }
}

const saveChanges = async (): Promise<void> => {
  if (!isOpen.value || loading.value || outbounds.value.length === 0) {
    return
  }

  // Check duplicate tags against both existing store tags and other items in the batch
  const seenBatchTags = new Set<string>()
  outbounds.value.forEach((o, index) => {
    const normalizedTag = String(o.tag ?? '').trim()
    if (outChecks.value[index] === 1) {
      seenBatchTags.add(normalizedTag)
      return
    }
    const isDuplicatedTag =
      !normalizedTag ||
      seenBatchTags.has(normalizedTag) ||
      dataStore.checkTag('outbound', 0, normalizedTag)
    if (!isDuplicatedTag) {
      seenBatchTags.add(normalizedTag)
    }
    outChecks.value[index] = isDuplicatedTag ? 2 : 0
  })

  // Save sequentially to avoid racing SQLite transactions and sing-box reloads
  loading.value = true
  const failedTags = new Set<string>()
  try {
    for (let index = 0; index < outbounds.value.length; index++) {
      if (!isOpen.value) {
        break
      }
      const itemTag = String(outbounds.value[index].tag ?? '')
      if (outChecks.value[index] === 1 || outChecks.value[index] === 2) {
        if (outChecks.value[index] === 2 && itemTag) {
          failedTags.add(itemTag)
        }
        continue
      }
      const outboundToSave = clonePlain(outbounds.value[index])
      if (
        index === generatedUrlTestIndex.value &&
        outboundToSave.type === 'urltest' &&
        Array.isArray(outboundToSave.outbounds)
      ) {
        outboundToSave.outbounds = outboundToSave.outbounds.filter((tag) => !failedTags.has(tag))
        if (outboundToSave.outbounds.length === 0) {
          outChecks.value[index] = 2
          continue
        }
      }
      outChecks.value[index] = 3
      const success = await dataStore.save('outbounds', 'new', outboundToSave)
      if (success) {
        outChecks.value[index] = 1
      } else {
        outChecks.value[index] = 2
        if (itemTag) {
          failedTags.add(itemTag)
        }
      }
    }
  } finally {
    loading.value = false
  }
}

watch(isOpen, (open) => {
  if (open) {
    resetData()
  }
})
</script>

<style scoped>
.sui-preview-table {
  border: 1px solid var(--sui-hairline);
  border-radius: var(--sui-radius-md);
}
</style>
