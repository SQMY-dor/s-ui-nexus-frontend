<template>
  <v-dialog
    transition="dialog-top-transition"
    width="100%"
    max-width="860"
    :model-value="isOpen"
    @update:model-value="onDialogUpdate"
  >
    <v-card class="sui-modal-card" :loading="fetching">
      <div class="sui-modal-header">
        <div class="d-flex align-center ga-3 min-w-0">
          <v-avatar color="primary" variant="tonal" size="34" rounded="md" class="flex-shrink-0">
            <v-icon icon="mdi-file-import-outline" size="18" aria-hidden="true" />
          </v-avatar>
          <div class="d-flex align-center ga-2 flex-wrap min-w-0">
            <div class="text-subtitle-1 font-weight-semibold text-truncate">
              {{ $t('rule.import.rulesTitle') }}
            </div>
            <v-chip v-if="parsed" size="small" color="primary" variant="tonal" class="sui-num">
              {{ parsed.rules?.length ?? 0 }} {{ $t('pages.rules') }} ·
              {{ parsed.rule_set?.length ?? 0 }} {{ $t('rule.ruleset') }}
            </v-chip>
          </div>
        </div>
        <v-btn
          type="button"
          icon="mdi-close"
          variant="text"
          size="small"
          :aria-label="$t('actions.close')"
          @click="close"
        />
      </div>

      <v-divider />

      <v-tabs v-model="tab" align-tabs="start" class="px-4" @update:model-value="tabChanged">
        <v-tab value="json">JSON</v-tab>
        <v-tab value="file">{{ $t('rule.import.uploadFile') }}</v-tab>
        <v-tab value="url">{{ $t('rule.import.fromUrl') }}</v-tab>
      </v-tabs>
      <v-divider />

      <div class="sui-modal-body">
        <v-window v-model="tab">
          <v-window-item value="json">
            <v-alert variant="tonal" type="info" density="compact" class="mb-3">
              {{ $t('rule.import.jsonHint') }}
            </v-alert>
            <v-textarea
              v-model="rawJson"
              dir="ltr"
              class="sui-mono"
              label="JSON"
              rows="10"
              hide-details
              spellcheck="false"
              :error="Boolean(error)"
            />
          </v-window-item>

          <v-window-item value="file">
            <v-alert variant="tonal" type="info" density="compact" class="mb-3">
              {{ $t('rule.import.fileJsonHint') }}
            </v-alert>
            <v-file-input
              :label="$t('rule.import.selectJson')"
              accept=".json"
              variant="outlined"
              density="compact"
              hide-details
              prepend-icon="mdi-file-code-outline"
              clearable
              @click:clear="tabChanged"
              @update:model-value="onFileUpload($event)"
            />
          </v-window-item>

          <v-window-item value="url">
            <v-alert variant="tonal" type="info" density="compact" class="mb-3">
              {{ $t('rule.import.urlHint') }}
            </v-alert>
            <v-text-field
              v-model="fetchUrl"
              dir="ltr"
              class="sui-mono"
              label="URL"
              hide-details
              spellcheck="false"
              placeholder="https://raw.githubusercontent.com/.../rules.json"
              @keydown.enter="fetchFromUrl"
            >
              <template #append>
                <v-btn
                  type="button"
                  color="primary"
                  variant="tonal"
                  size="small"
                  icon="mdi-download"
                  :loading="fetching"
                  :disabled="!fetchUrl.trim()"
                  :aria-label="$t('rule.import.parse')"
                  @click="fetchFromUrl"
                />
              </template>
            </v-text-field>
          </v-window-item>
        </v-window>

        <v-alert
          v-if="error"
          type="error"
          variant="tonal"
          density="compact"
          class="mt-3 import-error"
        >
          {{ error }}
        </v-alert>

        <template v-if="parsed">
          <v-divider class="my-4" />

          <v-alert
            v-if="hasConflicts"
            type="warning"
            variant="tonal"
            density="compact"
            :title="$t('rule.import.conflict')"
            class="mb-3"
          >
            <div class="text-body-2">
              {{
                $t('rule.import.conflictDesc', {
                  rules: props.existingRulesCount,
                  rulesets: props.existingRulesetsCount,
                })
              }}
            </div>
            <v-radio-group v-model="mode" hide-details density="compact" class="mt-2">
              <v-radio value="merge" :label="$t('rule.import.merge')" />
              <v-radio value="replace" :label="$t('rule.import.replace')" />
            </v-radio-group>
          </v-alert>

          <v-alert v-if="parsed.final" type="info" variant="tonal" density="compact" class="mb-3">
            <div class="d-flex align-center flex-wrap ga-2">
              <span>{{ $t('rule.import.finalOutbound') }}:</span>
              <v-chip size="small" color="secondary" variant="outlined" class="sui-mono">
                {{ parsed.final }}
              </v-chip>
            </div>
            <v-checkbox
              v-model="applyFinal"
              :label="$t('rule.import.applyFinal')"
              hide-details
              density="compact"
              class="mt-1"
            />
          </v-alert>

          <template v-if="parsed.rules?.length">
            <div class="sui-section-header">
              <span>{{ $t('pages.rules') }}</span>
              <v-chip size="small" color="success" variant="outlined" class="sui-num">
                {{ parsed.rules.length }}
              </v-chip>
            </div>
            <div class="sui-table-wrap sui-preview-table mb-4">
              <v-table density="compact">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>{{ $t('type') }}</th>
                    <th>{{ $t('admin.action') }}</th>
                    <th>{{ $t('objects.outbound') }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(r, i) in parsed.rules" :key="i">
                    <td class="sui-num text-medium-emphasis">{{ i + 1 }}</td>
                    <td>{{ String(r.type ?? 'simple') }}</td>
                    <td class="sui-mono text-caption">{{ String(r.action ?? '') }}</td>
                    <td class="sui-mono text-caption">{{ String(r.outbound ?? '-') }}</td>
                  </tr>
                </tbody>
              </v-table>
            </div>
          </template>

          <template v-if="parsed.rule_set?.length">
            <div class="sui-section-header">
              <span>{{ $t('rule.ruleset') }}</span>
              <div class="d-flex align-center ga-2">
                <v-chip size="small" color="success" variant="outlined" class="sui-num">
                  {{ parsed.rule_set.length }}
                </v-chip>
                <v-chip
                  v-if="skippedRulesets > 0"
                  v-tooltip:top="$t('rule.import.skipped')"
                  size="small"
                  color="warning"
                  variant="outlined"
                  class="sui-num"
                >
                  {{ skippedRulesets }}
                </v-chip>
              </div>
            </div>
            <div class="sui-table-wrap sui-preview-table">
              <v-table density="compact">
                <thead>
                  <tr>
                    <th>{{ $t('objects.tag') }}</th>
                    <th>{{ $t('ruleset.format') }}</th>
                    <th>{{ $t('type') }}</th>
                    <th>{{ $t('ruleset.interval') }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="(rs, i) in parsed.rule_set"
                    :key="i"
                    :class="{ 'sui-row-skipped': isSkippedRuleset(rs) }"
                  >
                    <td class="sui-mono text-caption">{{ String(rs.tag ?? '') }}</td>
                    <td>{{ String(rs.format ?? '') }}</td>
                    <td>{{ String(rs.type ?? '') }}</td>
                    <td class="sui-mono text-caption">{{ String(rs.update_interval ?? '-') }}</td>
                  </tr>
                </tbody>
              </v-table>
            </div>
          </template>
        </template>
      </div>

      <v-divider />

      <div class="sui-modal-actions">
        <v-btn
          v-if="tab === 'json'"
          type="button"
          variant="tonal"
          color="primary"
          prepend-icon="mdi-magnify"
          :disabled="rawJson.trim().length === 0"
          @click="parseJson"
        >
          {{ $t('rule.import.parse') }}
        </v-btn>
        <v-spacer />
        <v-btn type="button" variant="text" @click="close">
          {{ $t('actions.close') }}
        </v-btn>
        <v-btn type="button" color="primary" variant="flat" :disabled="!parsed" @click="save">
          {{ $t('actions.save') }}
        </v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  clonePlain,
  extractRouteBlock,
  validateExternalHttpUrl,
  type ExtractedRouteBlock,
} from './modalUtils'

interface Props {
  modelValue?: boolean
  visible?: boolean
  existingRulesCount?: number
  existingRulesetsCount?: number
  existingRulesetTags?: string[]
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: undefined,
  visible: false,
  existingRulesCount: 0,
  existingRulesetsCount: 0,
  existingRulesetTags: () => [],
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  save: [block: ExtractedRouteBlock, mode: 'merge' | 'replace', applyFinal: boolean]
  close: []
}>()

const FETCH_TIMEOUT_MS = 15000

const { t } = useI18n()

const tab = ref('json')
const rawJson = ref('')
const fetchUrl = ref('')
const fetching = ref(false)
let fetchSeq = 0
let abortController: AbortController | null = null
const error = ref('')
const parsed = ref<ExtractedRouteBlock | null>(null)
const mode = ref<'merge' | 'replace'>('merge')
const applyFinal = ref(false)

const isOpen = computed<boolean>(() => props.modelValue ?? props.visible)

const hasConflicts = computed<boolean>(
  () => props.existingRulesCount > 0 || props.existingRulesetsCount > 0,
)

const skippedRulesets = computed<number>(() => {
  if (!Array.isArray(parsed.value?.rule_set)) {
    return 0
  }
  const existing = new Set(props.existingRulesetTags)
  return parsed.value.rule_set.filter((rs) => typeof rs.tag === 'string' && existing.has(rs.tag))
    .length
})

const isSkippedRuleset = (rs: Record<string, unknown>): boolean =>
  mode.value === 'merge' && typeof rs.tag === 'string' && props.existingRulesetTags.includes(rs.tag)

const getErrorMessage = (err: unknown): string => (err instanceof Error ? err.message : String(err))

const isAbortError = (err: unknown): boolean => err instanceof Error && err.name === 'AbortError'

const abortPendingFetch = (): void => {
  fetchSeq++
  if (abortController) {
    abortController.abort()
    abortController = null
  }
  fetching.value = false
}

const tabChanged = (): void => {
  abortPendingFetch()
  rawJson.value = ''
  fetchUrl.value = ''
  error.value = ''
  parsed.value = null
  mode.value = hasConflicts.value ? 'merge' : 'replace'
  applyFinal.value = false
}

const setParsed = (block: ExtractedRouteBlock): void => {
  parsed.value = block
  mode.value = hasConflicts.value ? 'merge' : 'replace'
  applyFinal.value = false
}

const reset = (): void => {
  tab.value = 'json'
  tabChanged()
}

const parseJson = (): void => {
  error.value = ''
  parsed.value = null
  try {
    const block = extractRouteBlock(JSON.parse(rawJson.value))
    if (!block) {
      error.value = t('rule.import.errNoArrays')
      return
    }
    setParsed(block)
  } catch (err: unknown) {
    error.value = t('rule.import.errJsonParse', { message: getErrorMessage(err) })
  }
}

const fetchFromUrl = async (): Promise<void> => {
  if (fetching.value) {
    return
  }
  error.value = ''
  parsed.value = null
  const parsedUrl = validateExternalHttpUrl(fetchUrl.value)
  if (!parsedUrl) {
    error.value = t('rule.import.errFetch', { message: 'Invalid http(s) URL' })
    return
  }
  const seq = ++fetchSeq
  const controller = new AbortController()
  abortController = controller
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
  fetching.value = true
  try {
    const resp = await fetch(parsedUrl.href, {
      credentials: 'omit',
      redirect: 'follow',
      signal: controller.signal,
    })
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`)
    }
    const payload: unknown = await resp.json()
    if (seq !== fetchSeq || !isOpen.value) {
      return
    }
    const block = extractRouteBlock(payload)
    if (!block) {
      error.value = t('rule.import.errNoArraysFetched')
    } else {
      setParsed(block)
    }
  } catch (err: unknown) {
    if (seq !== fetchSeq || !isOpen.value) {
      return
    }
    error.value = t('rule.import.errFetch', {
      message: isAbortError(err) ? 'Request timed out' : getErrorMessage(err),
    })
  } finally {
    clearTimeout(timeoutId)
    if (abortController === controller) {
      abortController = null
    }
    if (seq === fetchSeq) {
      fetching.value = false
    }
  }
}

const onFileUpload = async (files: File | File[] | null | undefined): Promise<void> => {
  error.value = ''
  parsed.value = null
  if (files === null || files === undefined || (Array.isArray(files) && files.length === 0)) {
    return
  }
  const file = Array.isArray(files) ? files[0] : files
  if (!file) {
    error.value = t('rule.import.errNoFile')
    return
  }
  try {
    const block = extractRouteBlock(JSON.parse(await file.text()))
    if (!block) {
      error.value = t('rule.import.errNoArraysInFile')
      return
    }
    setParsed(block)
  } catch (err: unknown) {
    error.value = t('rule.import.errJsonParse', { message: getErrorMessage(err) })
  }
}

const save = (): void => {
  if (!parsed.value) {
    return
  }
  emit('save', clonePlain(parsed.value), mode.value, applyFinal.value)
}

const close = (): void => {
  abortPendingFetch()
  emit('update:modelValue', false)
  emit('close')
}

const onDialogUpdate = (value: boolean): void => {
  if (!value) {
    close()
  } else {
    emit('update:modelValue', true)
  }
}

onBeforeUnmount(() => {
  abortPendingFetch()
})

watch(isOpen, (open) => {
  if (open) {
    reset()
  } else {
    abortPendingFetch()
  }
})
</script>

<style scoped>
.import-error {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.sui-preview-table {
  border: 1px solid var(--sui-hairline);
  border-radius: var(--sui-radius-md);
}

.sui-row-skipped {
  opacity: 0.45;
}
</style>
