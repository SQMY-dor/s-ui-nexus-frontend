<template>
  <v-dialog v-model="dialog" max-width="620" width="100%">
    <v-card>
      <div class="sui-modal-header">
        <span class="text-subtitle-1 font-weight-semibold">{{ label }}</span>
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
      <v-card-text>
        <v-row>
          <v-col>{{ $t('rule.etaHint') }}</v-col>
        </v-row>
        <v-row>
          <v-col>
            <v-textarea
              v-model="localText"
              :label="label"
              variant="outlined"
              rows="16"
              :counter="$t('count')"
              persistent-counter
              :counter-value="countNonEmptyLines"
              spellcheck="false"
            />
          </v-col>
        </v-row>
      </v-card-text>
      <v-divider />
      <v-card-actions>
        <v-btn type="button" color="error" variant="plain" @click="resetChanges">
          {{ $t('reset') }}
        </v-btn>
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

const props = defineProps<{
  modelValue?: boolean
  visible?: boolean
  label?: string
  content?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  update: [values: string[]]
  close: []
}>()

const localText = ref('')

const dialog = computed<boolean>({
  get: () => Boolean(props.modelValue ?? props.visible),
  set: (value: boolean) => {
    emit('update:modelValue', value)
    if (!value) {
      emit('close')
    }
  },
})

watch(
  dialog,
  (open) => {
    if (open) {
      localText.value = props.content ?? ''
    }
  },
  { immediate: true },
)

const countNonEmptyLines = (value: string | number): number =>
  String(value ?? '')
    .split('\n')
    .filter((line) => line.trim().length > 0).length

const saveChanges = (): void => {
  const unique = [
    ...new Set(
      (localText.value || '')
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0),
    ),
  ]
  emit('update', unique)
  dialog.value = false
}

const resetChanges = (): void => {
  localText.value = props.content ?? ''
}

const closeModal = (): void => {
  dialog.value = false
}
</script>
