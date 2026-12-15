import { computed, readonly, ref, type ComputedRef, type Ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useLocale as useVuetifyLocale } from 'vuetify'
import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  isRtlLocale,
  isSupportedLocale,
  languages,
  setLocale as setI18nLocale,
  toBcp47Locale,
  type SupportedLocale,
} from '@/locales'
import { getStorageEnum, setStorageItem } from './useStorage'

/** Storage key for the persisted UI locale. */
export const LOCALE_STORAGE_KEY = 'locale'

/**
 * Converts an internal locale identifier into a BCP 47 HTML `lang` attribute value.
 */
export function toHtmlLang(locale: SupportedLocale): string {
  return toBcp47Locale(locale)
}

/**
 * Reads the persisted locale from `localStorage['locale']`, recovering safely
 * to {@link DEFAULT_LOCALE} on corrupt or unsupported values.
 */
export function readStoredLocale(): SupportedLocale {
  return getStorageEnum(LOCALE_STORAGE_KEY, SUPPORTED_LOCALES, DEFAULT_LOCALE)
}

/**
 * Applies `dir` (`rtl` for `fa`, `ltr` otherwise) and `lang` attributes to `<html>`.
 */
export function applyDocumentLocale(locale: SupportedLocale): void {
  if (typeof document === 'undefined') {
    return
  }
  document.documentElement.dir = isRtlLocale(locale) ? 'rtl' : 'ltr'
  document.documentElement.lang = toHtmlLang(locale)
}

/**
 * Reactive locale controller returned by {@link useLocale}.
 */
export interface UseLocaleReturn {
  locale: ComputedRef<SupportedLocale>
  isRtl: ComputedRef<boolean>
  loading: Readonly<Ref<boolean>>
  languages: typeof languages
  currentLanguageTitle: ComputedRef<string>
  changeLocale: (next: string) => Promise<SupportedLocale>
  isActiveLocale: (code: string) => boolean
}

/**
 * Coordinates lazy locale loading (`src/locales/index.ts`), Vuetify locale/RTL,
 * `localStorage['locale']` persistence, and `<html dir lang>` attributes.
 */
export function useLocale(): UseLocaleReturn {
  const { locale: i18nLocale } = useI18n()
  const vuetifyLocale = useVuetifyLocale()
  const loading = ref<boolean>(false)

  const locale = computed<SupportedLocale>(() => {
    const current = String(i18nLocale.value)
    return isSupportedLocale(current) ? current : DEFAULT_LOCALE
  })

  const isRtl = computed<boolean>(() => isRtlLocale(locale.value))

  const currentLanguageTitle = computed<string>(() => {
    const match = languages.find((lang) => lang.value === locale.value)
    return match?.title ?? 'Language'
  })

  const changeLocale = async (next: string): Promise<SupportedLocale> => {
    const target: SupportedLocale = isSupportedLocale(next) ? next : DEFAULT_LOCALE

    loading.value = true
    try {
      const resolved = await setI18nLocale(target)
      vuetifyLocale.current.value = resolved
      setStorageItem(LOCALE_STORAGE_KEY, resolved)
      applyDocumentLocale(resolved)
      return resolved
    } finally {
      loading.value = false
    }
  }

  const isActiveLocale = (code: string): boolean => locale.value === code

  return {
    locale,
    isRtl,
    loading: readonly(loading),
    languages,
    currentLanguageTitle,
    changeLocale,
    isActiveLocale,
  }
}
