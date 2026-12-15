<template>
  <v-btn type="button" size="small" variant="tonal" prepend-icon="mdi-code-json" @click="open">
    JSON
  </v-btn>
  <v-dialog v-model="visible" max-width="920" width="100%" scrollable>
    <v-card>
      <div class="sui-modal-header">
        <span class="text-subtitle-1 font-weight-semibold">Raw JSON editor</span>
        <v-btn
          type="button"
          icon="mdi-close"
          variant="text"
          size="small"
          :aria-label="$t('actions.close')"
          @click="visible = false"
        />
      </div>
      <v-divider />
      <v-card-text>
        <v-alert v-if="error" type="error" variant="tonal" class="mb-3">{{ error }}</v-alert>
        <div class="sui-json-editor-wrap sui-mono" dir="ltr">
          <v-textarea
            v-model="content"
            dir="ltr"
            auto-grow
            rows="18"
            max-rows="28"
            spellcheck="false"
            class="json-editor sui-mono"
            hide-details
          />
        </div>
      </v-card-text>
      <v-divider />
      <v-card-actions>
        <v-spacer />
        <v-btn type="button" @click="visible = false">{{ $t('ui.cancel') }}</v-btn>
        <v-btn type="button" variant="tonal" @click="format">Format</v-btn>
        <v-btn type="button" color="primary" @click="apply">Apply</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts" generic="T extends object">
import { ref } from 'vue'

const props = defineProps<{
  modelValue: T
}>()

const emit = defineEmits<{
  'update:modelValue': [value: T]
}>()

const visible = ref(false)
const content = ref('')
const error = ref('')

const open = (): void => {
  content.value = JSON.stringify(props.modelValue, null, 2)
  error.value = ''
  visible.value = true
}

const parse = (): T => {
  const value: unknown = JSON.parse(content.value)
  if (value === null || Array.isArray(value) || typeof value !== 'object') {
    throw new Error('The root value must be a JSON object')
  }
  return value as T
}

const getErrorMessage = (exception: unknown): string =>
  exception instanceof Error ? exception.message : String(exception)

const format = (): void => {
  try {
    content.value = JSON.stringify(parse(), null, 2)
    error.value = ''
  } catch (exception: unknown) {
    error.value = getErrorMessage(exception)
  }
}

const apply = (): void => {
  try {
    emit('update:modelValue', parse())
    error.value = ''
    visible.value = false
  } catch (exception: unknown) {
    error.value = getErrorMessage(exception)
  }
}
</script>

<style scoped>
.sui-json-editor-wrap {
  direction: ltr;
}

.json-editor :deep(textarea) {
  direction: ltr;
  font-family: var(--sui-font-mono);
  font-size: 0.8125rem;
  line-height: 1.5;
}
</style>
