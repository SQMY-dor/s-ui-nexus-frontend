import { watch } from 'vue'
import { createI18n } from 'vue-i18n'
import { en, type BaseLocaleMessages } from './en'
import { withNexus } from './nexus'

export { type BaseLocaleMessages } from './en'

/** Ordered list of supported UI locale codes. */
export const SUPPORTED_LOCALES = [
  'en',
  'fa',
  'vi',
  'zhHans',
  'zhHant',
  'ru',
  'ja',
  'fr',
  'la',
] as const

/** Union of all supported UI locale codes. */
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number]

/** Default fallback locale eagerly bundled in the main entry chunk. */
export const DEFAULT_LOCALE: SupportedLocale = 'en'

/** Display metadata for the language switcher. */
export interface LanguageOption {
  readonly title: string
  readonly value: SupportedLocale
}

/** Language picker options rendered in the app bar and login screen. */
export const languages: readonly LanguageOption[] = [
  { title: 'English', value: 'en' },
  { title: 'فارسی', value: 'fa' },
  { title: 'Tiếng Việt', value: 'vi' },
  { title: '简体中文', value: 'zhHans' },
  { title: '繁體中文', value: 'zhHant' },
  { title: 'Русский', value: 'ru' },
  { title: '日本語', value: 'ja' },
  { title: 'Français', value: 'fr' },
  { title: 'Latina', value: 'la' },
]

const SUPPORTED_LOCALE_SET: ReadonlySet<string> = new Set(SUPPORTED_LOCALES)
const RTL_LOCALE_SET: ReadonlySet<string> = new Set(['fa'])

/** Type guard verifying that a value is one of the supported locale codes. */
export const isSupportedLocale = (value: unknown): value is SupportedLocale =>
  typeof value === 'string' && SUPPORTED_LOCALE_SET.has(value)

/** Returns true when the given locale renders right-to-left. */
export const isRtlLocale = (code: string): boolean => RTL_LOCALE_SET.has(code)

/** Maps internal vue-i18n locale codes to standard BCP-47 language tags. */
export const toBcp47Locale = (code: string): string => {
  switch (code) {
    case 'zhHans':
      return 'zh-cn'
    case 'zhHant':
      return 'zh-tw'
    default:
      return code
  }
}

const readRawStoredLocale = (): string | null => {
  try {
    return localStorage.getItem('locale')
  } catch {
    return null
  }
}

/**
 * Reads and validates the persisted locale from `localStorage`, recovering
 * cleanly to `'en'` on missing, unknown, or corrupt values.
 */
export const getInitialLocale = (): SupportedLocale => {
  const stored = readRawStoredLocale()
  return isSupportedLocale(stored) ? stored : DEFAULT_LOCALE
}

const applyDocumentLocale = (code: SupportedLocale): void => {
  if (typeof document === 'undefined') {
    return
  }
  document.documentElement.lang = toBcp47Locale(code)
  document.documentElement.dir = isRtlLocale(code) ? 'rtl' : 'ltr'
}

type LazyLocale = Exclude<SupportedLocale, 'en'>
type LocaleLoader = () => Promise<BaseLocaleMessages>

const LOCALE_LOADERS: Record<LazyLocale, LocaleLoader> = {
  fa: async () => (await import('./fa')).fa,
  fr: async () => (await import('./fr')).fr,
  ja: async () => (await import('./ja')).ja,
  la: async () => (await import('./la')).la,
  ru: async () => (await import('./ru')).ru,
  vi: async () => (await import('./vi')).vi,
  zhHans: async () => (await import('./zhcn')).zhcn,
  zhHant: async () => (await import('./zhtw')).zhtw,
}

const initialLocale: SupportedLocale = getInitialLocale()

const initialMessages: Record<string, BaseLocaleMessages> = {
  [DEFAULT_LOCALE]: withNexus(DEFAULT_LOCALE, en),
}

/** Global vue-i18n instance with English eagerly loaded and other locales lazy-loaded on demand. */
export const i18n = createI18n({
  legacy: false,
  locale: initialLocale,
  fallbackLocale: DEFAULT_LOCALE,
  fallbackWarn: false,
  missingWarn: false,
  messages: initialMessages,
})

const loadedLocales = new Set<SupportedLocale>([DEFAULT_LOCALE])
const pendingLoads = new Map<SupportedLocale, Promise<SupportedLocale>>()

/**
 * Dynamically loads a locale's message chunk and registers it with `i18n`.
 * Unknown or invalid locale values safely resolve to `'en'`.
 */
export const loadLocale = async (target: string): Promise<SupportedLocale> => {
  if (!isSupportedLocale(target)) {
    return DEFAULT_LOCALE
  }
  if (loadedLocales.has(target)) {
    return target
  }
  const existing = pendingLoads.get(target)
  if (existing !== undefined) {
    return existing
  }
  const loadPromise = (async (): Promise<SupportedLocale> => {
    const loader = LOCALE_LOADERS[target as LazyLocale]
    const messages = await loader()
    i18n.global.setLocaleMessage(target, withNexus(target, messages))
    loadedLocales.add(target)
    return target
  })()
  pendingLoads.set(target, loadPromise)
  try {
    return await loadPromise
  } finally {
    pendingLoads.delete(target)
  }
}

/**
 * Loads the target locale on demand, activates it on `i18n`, updates
 * `<html lang dir>`, and persists it to `localStorage`.
 */
export const setLocale = async (target: string): Promise<SupportedLocale> => {
  const resolved: SupportedLocale = isSupportedLocale(target) ? target : DEFAULT_LOCALE
  await loadLocale(resolved)
  i18n.global.locale.value = resolved
  applyDocumentLocale(resolved)
  try {
    localStorage.setItem('locale', resolved)
  } catch {
    // Ignore storage write failures in restricted contexts.
  }
  return resolved
}

applyDocumentLocale(initialLocale)
if (initialLocale !== DEFAULT_LOCALE) {
  void loadLocale(initialLocale)
}

// Keep direct assignments to `i18n.global.locale.value` lazy-loading seamlessly.
watch(i18n.global.locale, (nextLocale) => {
  if (isSupportedLocale(nextLocale)) {
    applyDocumentLocale(nextLocale)
    if (!loadedLocales.has(nextLocale)) {
      void loadLocale(nextLocale)
    }
  }
})

/** Initial BCP-47 locale tag kept for legacy callers importing `locale`. */
export const locale: string = toBcp47Locale(initialLocale)
