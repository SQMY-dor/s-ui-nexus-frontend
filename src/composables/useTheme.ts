import { computed, getCurrentScope, onScopeDispose, ref, type ComputedRef } from 'vue'
import { useTheme as useVuetifyTheme } from 'vuetify'
import { getStorageEnum, setStorageItem } from './useStorage'

/** Supported user theme preferences persisted in `localStorage['theme']`. */
export type ThemeMode = 'light' | 'dark' | 'system'

/** Storage key for the persisted theme mode. */
export const THEME_STORAGE_KEY = 'theme'

/** Ordered list of supported theme preference modes. */
export const THEME_MODES: readonly ThemeMode[] = ['light', 'dark', 'system']

const DARK_MEDIA_QUERY = '(prefers-color-scheme: dark)'

/**
 * Reads the stored theme preference from `localStorage['theme']`, safely
 * degrading to `'system'` on corrupt or unknown values.
 */
export function readStoredTheme(): ThemeMode {
  return getStorageEnum(THEME_STORAGE_KEY, THEME_MODES, 'system')
}

/**
 * Evaluates whether the OS currently prefers a dark color scheme.
 */
export function resolveSystemDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  try {
    return window.matchMedia(DARK_MEDIA_QUERY).matches
  } catch {
    return false
  }
}

/**
 * Reactive theme controller returned by {@link useTheme}.
 */
export interface UseThemeReturn {
  mode: ComputedRef<ThemeMode>
  isDark: ComputedRef<boolean>
  resolvedTheme: ComputedRef<'light' | 'dark'>
  themeIcon: ComputedRef<string>
  setTheme: (next: ThemeMode) => void
  cycleTheme: () => void
}

const storedMode = ref<ThemeMode>(readStoredTheme())
const systemPrefersDark = ref<boolean>(resolveSystemDark())

/**
 * Manages `'light' | 'dark' | 'system'` theme state synchronized with Vuetify,
 * `localStorage['theme']`, and OS `prefers-color-scheme` changes.
 */
export function useTheme(): UseThemeReturn {
  const vuetifyTheme = useVuetifyTheme()

  // Sync module state with Vuetify's active theme on first mount.
  const currentVuetifyMode: ThemeMode = vuetifyTheme.isSystem.value
    ? 'system'
    : vuetifyTheme.name.value === 'dark'
      ? 'dark'
      : 'light'
  storedMode.value = currentVuetifyMode

  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    const mediaQuery = window.matchMedia(DARK_MEDIA_QUERY)
    systemPrefersDark.value = mediaQuery.matches
    const onMediaChange = (event: MediaQueryListEvent): void => {
      systemPrefersDark.value = event.matches
      if (storedMode.value === 'system') {
        vuetifyTheme.change('system')
      }
    }
    mediaQuery.addEventListener('change', onMediaChange)
    if (getCurrentScope()) {
      onScopeDispose(() => {
        mediaQuery.removeEventListener('change', onMediaChange)
      })
    }
  }

  const mode = computed<ThemeMode>(() => {
    if (vuetifyTheme.isSystem.value) {
      return 'system'
    }
    return vuetifyTheme.name.value === 'dark' ? 'dark' : 'light'
  })

  const isDark = computed<boolean>(() => {
    if (mode.value === 'system') {
      return vuetifyTheme.current.value.dark || systemPrefersDark.value
    }
    return mode.value === 'dark'
  })

  const resolvedTheme = computed<'light' | 'dark'>(() => (isDark.value ? 'dark' : 'light'))

  const themeIcon = computed<string>(() => {
    if (mode.value === 'light') {
      return 'mdi-white-balance-sunny'
    }
    if (mode.value === 'dark') {
      return 'mdi-weather-night'
    }
    return 'mdi-theme-light-dark'
  })

  const setTheme = (next: ThemeMode): void => {
    const validNext: ThemeMode = THEME_MODES.includes(next) ? next : 'system'
    storedMode.value = validNext
    vuetifyTheme.change(validNext)
    setStorageItem(THEME_STORAGE_KEY, validNext)
  }

  const cycleTheme = (): void => {
    const currentIndex = THEME_MODES.indexOf(mode.value)
    const nextMode = THEME_MODES[(currentIndex + 1) % THEME_MODES.length] ?? 'system'
    setTheme(nextMode)
  }

  return {
    mode,
    isDark,
    resolvedTheme,
    themeIcon,
    setTheme,
    cycleTheme,
  }
}
