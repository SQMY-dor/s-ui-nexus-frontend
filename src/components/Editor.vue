<template>
  <v-dialog
    :model-value="dialogOpen"
    transition="dialog-bottom-transition"
    max-width="800"
    width="100%"
    @update:model-value="onDialogUpdate"
  >
    <v-card class="rounded-lg">
      <div class="sui-modal-header">
        <span class="text-subtitle-1 font-weight-semibold">{{ title }}</span>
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
      <v-card-text class="sui-editor-body">
        <div class="sui-code-editor sui-mono" dir="ltr">
          <div ref="lineNumbersRef" class="sui-line-numbers" aria-hidden="true">
            <span v-for="n in lineCount" :key="n">{{ n }}</span>
          </div>
          <v-textarea
            ref="textareaRef"
            v-model="content"
            class="sui-code-textarea sui-mono"
            dir="ltr"
            hide-details
            variant="outlined"
            bg-color="background"
            no-resize
            auto-grow
            spellcheck="false"
            @scroll.capture="syncScroll"
          />
        </div>
      </v-card-text>
      <v-divider />
      <v-card-actions>
        <v-spacer />
        <v-btn type="button" color="primary" variant="outlined" @click="closeModal">
          {{ $t('actions.close') }}
        </v-btn>
        <v-btn type="button" color="primary" variant="tonal" @click="saveChanges">
          {{ $t('actions.save') }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

interface ComponentWithEl {
  $el?: HTMLElement
}

const props = defineProps<{
  modelValue?: boolean
  visible?: boolean
  data?: string
  title?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  close: []
  save: [content: string]
}>()

const content = ref<string>(props.data ?? '')
const lineNumbersRef = ref<HTMLElement | null>(null)
const textareaRef = ref<ComponentWithEl | null>(null)

const dialogOpen = computed<boolean>(() => Boolean(props.modelValue ?? props.visible))

const lineCount = computed<number>(() => String(content.value ?? '').split('\n').length)

watch(dialogOpen, (open) => {
  if (open) {
    content.value = props.data ?? ''
  }
})

const syncScroll = (): void => {
  const textarea = textareaRef.value?.$el?.querySelector('textarea')
  if (lineNumbersRef.value && textarea) {
    lineNumbersRef.value.scrollTop = textarea.scrollTop
  }
}

const onDialogUpdate = (value: boolean): void => {
  emit('update:modelValue', value)
  if (!value) {
    emit('close')
  }
}

const closeModal = (): void => {
  emit('update:modelValue', false)
  emit('close')
}

const saveChanges = (): void => {
  emit('save', content.value)
}
</script>

<style scoped>
.sui-editor-body {
  padding-block: 12px;
  padding-inline: 16px;
  overflow-y: auto;
}

.sui-code-editor {
  direction: ltr;
  display: flex;
  border: 1px solid rgb(var(--v-theme-outline));
  border-radius: var(--sui-radius-sm, 6px);
  overflow: hidden;
  font-size: 0.875rem;
}

.sui-line-numbers {
  inline-size: 40px;
  background: rgb(var(--v-theme-surface));
  text-align: end;
  padding-block: 12px;
  padding-inline: 4px 8px;
  line-height: 1.5;
  overflow-y: hidden;
  user-select: none;
  display: flex;
  flex-direction: column;
}

.sui-line-numbers span {
  display: block;
  line-height: 1.5;
  block-size: 1.5em;
  font-family: var(--sui-font-mono);
}

.sui-code-textarea :deep(.v-field__input) {
  padding-block: 12px;
  padding-inline: 8px;
  line-height: 1.5;
  font-family: var(--sui-font-mono);
  white-space: pre;
  mask-image: inherit;
  font-size: 0.875rem;
}

.sui-code-textarea :deep(textarea) {
  margin-block-start: 0;
  padding-block-start: 0;
}
</style>
