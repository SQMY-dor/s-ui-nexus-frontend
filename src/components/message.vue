<template>
  <Notivue v-slot="item">
    <NotivueSwipe :item="item">
      <Notification
        :item="item"
        :theme="toastTheme"
        :dir="direction"
        :icons="outlinedIcons"
        :hide-close="true"
        @click="item.clear"
      />
    </NotivueSwipe>
  </Notivue>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {
  Notivue,
  Notification,
  NotivueSwipe,
  outlinedIcons,
  lightTheme,
  darkTheme,
  type NotivueTheme,
} from 'notivue'
import { useLocale, useTheme } from '@/composables'

const { isDark } = useTheme()
const { isRtl } = useLocale()

const suiLightToast: NotivueTheme = {
  ...lightTheme,
  '--nv-global-bg': '#ffffff',
  '--nv-global-fg': '#0f172a',
  '--nv-global-border': '#cbd5e1',
  '--nv-global-accent': '#0f766e',
  '--nv-success-accent': '#15803d',
  '--nv-error-accent': '#dc2626',
  '--nv-warning-accent': '#b45309',
  '--nv-info-accent': '#0369a1',
  '--nv-promise-accent': '#0f766e',
  '--nv-tip-width': '3px',
  '--nv-border-width': '1px',
  '--nv-radius': '10px',
  '--nv-width': 'min(420px, calc(100vw - 24px))',
  '--nv-shadow': '0 10px 30px -10px rgb(15 23 42 / 14%), 0 4px 12px -4px rgb(15 23 42 / 8%)',
}

const suiDarkToast: NotivueTheme = {
  ...darkTheme,
  '--nv-global-bg': '#151e2e',
  '--nv-global-fg': '#e2e8f0',
  '--nv-global-border': '#334155',
  '--nv-global-accent': '#2dd4bf',
  '--nv-success-accent': '#34d399',
  '--nv-error-accent': '#f87171',
  '--nv-warning-accent': '#fbbf24',
  '--nv-info-accent': '#38bdf8',
  '--nv-promise-accent': '#2dd4bf',
  '--nv-tip-width': '3px',
  '--nv-border-width': '1px',
  '--nv-radius': '10px',
  '--nv-width': 'min(420px, calc(100vw - 24px))',
  '--nv-shadow': '0 14px 36px -10px rgb(0 0 0 / 55%), 0 4px 14px -4px rgb(0 0 0 / 35%)',
}

const toastTheme = computed<NotivueTheme>(() => (isDark.value ? suiDarkToast : suiLightToast))
const direction = computed<'rtl' | 'ltr'>(() => (isRtl.value ? 'rtl' : 'ltr'))
</script>
