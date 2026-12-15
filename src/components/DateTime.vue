<template>
  <div class="sui-datetime">
    <v-text-field
      :id="fieldId"
      v-model="dateFormatted"
      :label="$t('date.expiry')"
      prepend-inner-icon="mdi-calendar"
      readonly
      hide-details
    />
    <DatePicker
      v-model="inputValue"
      :locale="locale"
      :element="fieldId"
      compact-time
      type="datetime"
    >
      <template #next-month>
        <v-icon icon="mdi-chevron-right" />
      </template>
      <template #prev-month>
        <v-icon icon="mdi-chevron-left" />
      </template>
      <template #submit-btn="{ submit: submitPicker, canSubmit }">
        <v-btn type="button" :disabled="!canSubmit" @click="submitPicker">
          {{ $t('submit') }}
        </v-btn>
      </template>
      <template #cancel-btn="{ vm }">
        <v-btn type="button" @click="reset(vm)">
          {{ $t('reset') }}
        </v-btn>
      </template>
      <template #now-btn="{ goToday }">
        <v-btn type="button" @click="goToday">
          {{ $t('now') }}
        </v-btn>
      </template>
    </DatePicker>
  </div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, ref, useId } from 'vue'
import { i18n, toBcp47Locale } from '@/locales'

interface PickerVm {
  visible?: boolean
}

// Keep vue3-persian-datetime-picker and moment locales strictly lazy-split in
// the vendor-datepicker chunk instead of eagerly bundling them into the entry.
const DatePicker = defineAsyncComponent(async () => {
  await Promise.all([
    import('moment/locale/ru'),
    import('moment/locale/vi'),
    import('moment/locale/zh-cn'),
    import('moment/locale/zh-tw'),
  ])
  return import('vue3-persian-datetime-picker')
})

const props = defineProps<{
  expiry?: number | string | null
}>()

const emit = defineEmits<{
  submit: [timestamp: number]
}>()

const fieldId = `expiry-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
const input = ref<Date>(new Date())

const locale = computed<string>(() => toBcp47Locale(i18n.global.locale.value))

const expDate = computed<number>(() => {
  const n = Number(props.expiry ?? 0)
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
})

const dateFormatted = computed<string>(() => {
  if (expDate.value === 0) {
    return i18n.global.t('unlimited')
  }
  const date = new Date(expDate.value * 1000)
  return Number.isNaN(date.getTime())
    ? i18n.global.t('unlimited')
    : date.toLocaleString(locale.value)
})

const submit = (): void => {
  const ms = input.value.getTime()
  if (!Number.isFinite(ms)) {
    return
  }
  emit('submit', Math.floor(ms / 1000))
}

const inputValue = computed<Date, string | Date>({
  get: () => (expDate.value === 0 ? new Date() : new Date(expDate.value * 1000)),
  set: (value: string | Date) => {
    const parsed = new Date(value)
    if (Number.isNaN(parsed.getTime())) {
      return
    }
    input.value = parsed
    submit()
  },
})

const reset = (vm: PickerVm | null | undefined): void => {
  emit('submit', 0)
  input.value = new Date()
  if (vm) {
    vm.visible = false
  }
}
</script>

<style scoped>
.sui-datetime :deep(.vpd-wrapper .vpd-addon-list),
.sui-datetime :deep(.vpd-wrapper .vpd-addon-list-item) {
  background-color: rgb(var(--v-theme-background));
  border-color: rgb(var(--v-theme-background));
}

.sui-datetime :deep(.vpd-wrapper .vpd-content) {
  background-color: rgb(var(--v-theme-background));
}

.sui-datetime :deep(.vpd-wrapper .vpd-addon-list-item.vpd-selected),
.sui-datetime :deep(.vpd-wrapper .vpd-addon-list-item:hover) {
  background-color: rgb(var(--v-theme-primary));
}

.sui-datetime :deep(.vpd-wrapper .vpd-close-addon) {
  color: rgb(var(--v-theme-on-surface));
  background-color: transparent;
}

.sui-datetime :deep(.vpd-wrapper .vpd-controls) {
  overflow-x: hidden;
}

.sui-datetime :deep(.vpd-wrapper .vpd-month-label) {
  inline-size: auto;
}

.sui-datetime :deep(.vpd-wrapper .vpd-actions button:hover) {
  background-color: transparent;
}

.sui-datetime :deep(.vpd-wrapper[data-type='datetime'].vpd-compact-time .vpd-time) {
  border-block-start: 0;
}

.sui-datetime :deep(.vpd-wrapper .vpd-time .vpd-time-h .vpd-counter-item),
.sui-datetime :deep(.vpd-wrapper .vpd-time .vpd-time-m .vpd-counter-item) {
  vertical-align: top;
}
</style>
