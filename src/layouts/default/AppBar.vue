<template>
  <v-app-bar flat elevation="0" height="56" class="sui-topbar px-2 px-sm-3">
    <v-btn
      v-if="props.isMobile"
      type="button"
      icon="mdi-menu"
      variant="text"
      size="small"
      :aria-label="$t('ui.expandSidebar')"
      @click="emit('toggleDrawer')"
    />
    <v-btn
      v-else
      type="button"
      :icon="props.rail ? 'mdi-menu' : 'mdi-menu-open'"
      variant="text"
      size="small"
      :class="{ 'sui-flip-rtl': !props.rail }"
      :aria-label="props.rail ? $t('ui.expandSidebar') : $t('ui.collapseSidebar')"
      :title="props.rail ? $t('ui.expandSidebar') : $t('ui.collapseSidebar')"
      @click="emit('toggleRail')"
    />

    <div class="sui-topbar-heading d-flex align-center ms-1">
      <template v-if="navMatch">
        <span
          class="sui-topbar-group text-body-2 text-medium-emphasis d-none d-sm-inline text-truncate"
        >
          {{ $t(navMatch.groupTitle) }}
        </span>
        <v-icon
          :icon="isRtl ? 'mdi-chevron-left' : 'mdi-chevron-right'"
          size="16"
          class="mx-1 text-medium-emphasis d-none d-sm-inline-flex flex-shrink-0"
          aria-hidden="true"
        />
      </template>
      <span class="sui-topbar-title text-truncate">{{ pageTitle }}</span>
    </div>

    <v-spacer />

    <div class="d-flex align-center ga-1 flex-shrink-0">
      <v-menu location="bottom end">
        <template #activator="{ props: activatorProps }">
          <v-btn
            type="button"
            icon
            variant="text"
            size="small"
            v-bind="activatorProps"
            :aria-label="localeAriaLabel"
            :title="currentLanguageTitle"
          >
            <v-icon icon="mdi-translate" size="20" aria-hidden="true" />
          </v-btn>
        </template>
        <v-list density="compact" nav min-width="160">
          <v-list-item
            v-for="lang in languages"
            :key="lang.value"
            :active="isActiveLocale(lang.value)"
            color="primary"
            rounded="md"
            @click="onSelectLocale(lang.value)"
          >
            <v-list-item-title>{{ lang.title }}</v-list-item-title>
            <template v-if="isActiveLocale(lang.value)" #append>
              <v-icon icon="mdi-check" size="16" aria-hidden="true" />
            </template>
          </v-list-item>
        </v-list>
      </v-menu>

      <v-menu location="bottom end">
        <template #activator="{ props: activatorProps }">
          <v-btn
            type="button"
            icon
            variant="text"
            size="small"
            v-bind="activatorProps"
            :aria-label="themeAriaLabel"
            :title="$t(`theme.${mode}`)"
          >
            <v-icon :icon="themeIcon" size="20" aria-hidden="true" />
          </v-btn>
        </template>
        <v-list density="compact" nav min-width="160">
          <v-list-item
            v-for="th in themeOptions"
            :key="th.value"
            :prepend-icon="th.icon"
            :active="mode === th.value"
            color="primary"
            rounded="md"
            @click="onSelectTheme(th.value)"
          >
            <v-list-item-title>{{ $t(`theme.${th.value}`) }}</v-list-item-title>
            <template v-if="mode === th.value" #append>
              <v-icon icon="mdi-check" size="16" aria-hidden="true" />
            </template>
          </v-list-item>
        </v-list>
      </v-menu>
    </div>
  </v-app-bar>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { useLocale, useTheme, type ThemeMode } from '@/composables'
import { findNavMatch } from './navigation'

interface Props {
  isMobile: boolean
  rail: boolean
}

const props = defineProps<Props>()

const emit = defineEmits<{
  toggleDrawer: []
  toggleRail: []
}>()

const route = useRoute()
const { t } = useI18n()
const { mode, themeIcon, setTheme } = useTheme()
const { isRtl, languages, currentLanguageTitle, changeLocale, isActiveLocale } = useLocale()

const themeOptions: ReadonlyArray<{ readonly value: ThemeMode; readonly icon: string }> = [
  { value: 'light', icon: 'mdi-white-balance-sunny' },
  { value: 'dark', icon: 'mdi-weather-night' },
  { value: 'system', icon: 'mdi-laptop' },
]

const navMatch = computed(() => findNavMatch(route.path))

const pageTitle = computed<string>(() => {
  if (route.name) {
    return t(String(route.name))
  }
  if (navMatch.value) {
    return t(navMatch.value.itemTitle)
  }
  return ''
})

const localeAriaLabel = computed<string>(() => `Language: ${currentLanguageTitle.value}`)
const themeAriaLabel = computed<string>(() => `Theme: ${t(`theme.${mode.value}`)}`)

const onSelectLocale = async (code: string): Promise<void> => {
  if (isActiveLocale(code)) {
    return
  }
  await changeLocale(code)
}

const onSelectTheme = (next: ThemeMode): void => {
  setTheme(next)
}
</script>

<style scoped>
.sui-topbar.v-app-bar.v-toolbar {
  background: var(--sui-topbar-bg);
  backdrop-filter: blur(12px);
  border-block-end: 1px solid var(--sui-hairline);
  box-shadow: none;
}

.sui-topbar-heading {
  gap: 2px;
  min-inline-size: 0;
  flex: 0 1 auto;
  overflow: hidden;
}

.sui-topbar-group {
  font-size: 0.875rem;
  font-weight: 400;
}

.sui-topbar-title {
  font-size: 0.9375rem;
  font-weight: 600;
  color: rgb(var(--v-theme-on-surface));
  letter-spacing: -0.005em;
}
</style>
