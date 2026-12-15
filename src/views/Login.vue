<template>
  <v-main id="main-content" class="sui-login-main" tabindex="-1">
    <div class="sui-login-shell">
      <header class="sui-login-topbar d-flex align-center justify-end ga-1 pa-3 pa-sm-4">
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
      </header>

      <div class="sui-login-stage">
        <v-card class="sui-login-card" elevation="0" border rounded="lg">
          <div class="d-flex flex-column align-center text-center mb-6">
            <BrandLogo :size="44" />
            <h1 class="sui-login-title mt-3">S-UI Nexus</h1>
            <p class="sui-login-subtitle text-medium-emphasis mt-1 mb-0">
              {{ $t('ui.brandSubtitle') }}
            </p>
          </div>

          <v-form ref="form" @submit.prevent="login">
            <v-text-field
              v-model="username"
              :label="$t('login.username')"
              :rules="usernameRules"
              variant="outlined"
              density="comfortable"
              prepend-inner-icon="mdi-account-outline"
              autocomplete="username"
              class="mb-2"
              autofocus
              required
            />

            <v-text-field
              v-model="password"
              :label="$t('login.password')"
              :rules="passwordRules"
              :type="showPassword ? 'text' : 'password'"
              variant="outlined"
              density="comfortable"
              prepend-inner-icon="mdi-lock-outline"
              autocomplete="current-password"
              class="mb-2"
              required
            >
              <template #append-inner>
                <v-btn
                  type="button"
                  :icon="showPassword ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
                  variant="text"
                  size="x-small"
                  density="comfortable"
                  :aria-label="showPassword ? $t('ui.hidePassword') : $t('ui.showPassword')"
                  :aria-pressed="showPassword"
                  @click="showPassword = !showPassword"
                />
              </template>
            </v-text-field>

            <v-text-field
              v-if="requires2FA"
              v-model="otp"
              :label="$t('auth.twoFactorCode')"
              variant="outlined"
              density="comfortable"
              prepend-inner-icon="mdi-shield-key-outline"
              autocomplete="one-time-code"
              class="mb-2 sui-mono"
              autofocus
              required
            />

            <v-btn
              :loading="loading"
              type="submit"
              color="primary"
              variant="flat"
              size="large"
              block
              class="sui-login-submit mt-2"
            >
              {{ $t('login.title') }}
            </v-btn>
          </v-form>

          <template v-if="authMethods.passkey || authMethods.oidc">
            <v-divider class="my-5" />
            <div class="d-flex flex-column ga-2">
              <v-btn
                v-if="authMethods.passkey"
                type="button"
                :disabled="!username.trim()"
                :loading="loading"
                block
                variant="tonal"
                color="primary"
                size="large"
                prepend-icon="mdi-key-variant"
                @click="passkeyLogin"
              >
                {{ $t('auth.passkey') }}
              </v-btn>
              <v-btn
                v-if="authMethods.oidc"
                type="button"
                :loading="loading"
                block
                variant="outlined"
                size="large"
                prepend-icon="mdi-login-variant"
                @click="oidcLogin"
              >
                {{ $t('auth.oidcSso') }}
              </v-btn>
            </div>
          </template>
        </v-card>
      </div>
    </div>
  </v-main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { push } from 'notivue'
import BrandLogo from '@/components/ui/BrandLogo.vue'
import { useLocale, useTheme, type ThemeMode } from '@/composables'
import { i18n } from '@/locales'
import { HttpUtils } from '@/plugins/httputil'
import { loginWithPasskey } from '@/plugins/webauthn'

interface AuthMethods {
  oidc: boolean
  passkey: boolean
  totp: boolean
}

interface LoginResponse {
  requires2FA?: boolean
}

interface OidcStartResponse {
  url?: string
}

interface FormHandle {
  validate: () => Promise<{ valid: boolean }>
}

const { t } = useI18n()
const router = useRouter()
const { mode, themeIcon, setTheme } = useTheme()
const { languages, currentLanguageTitle, changeLocale, isActiveLocale } = useLocale()

const themeOptions: ReadonlyArray<{ readonly value: ThemeMode; readonly icon: string }> = [
  { value: 'light', icon: 'mdi-white-balance-sunny' },
  { value: 'dark', icon: 'mdi-weather-night' },
  { value: 'system', icon: 'mdi-laptop' },
]

const form = ref<FormHandle | null>(null)
const username = ref('')
const password = ref('')
const showPassword = ref(false)
const loading = ref(false)
const otp = ref('')
const requires2FA = ref(false)
const authMethods = ref<AuthMethods>({ oidc: false, passkey: false, totp: true })

const usernameRules = [
  (value: string): boolean | string => {
    if (value.length > 0) {
      return true
    }
    return i18n.global.t('login.unRules')
  },
]

const passwordRules = [
  (value: string): boolean | string => {
    if (value.length > 0) {
      return true
    }
    return i18n.global.t('login.pwRules')
  },
]

const localeAriaLabel = computed<string>(() => `Language: ${currentLanguageTitle.value}`)
const themeAriaLabel = computed<string>(() => `Theme: ${t(`theme.${mode.value}`)}`)

const parseSafeHttpUrl = (rawUrl: unknown): string | null => {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return null
  }
  try {
    const parsed = new URL(rawUrl.trim())
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString()
    }
  } catch {
    return null
  }
  return null
}

onMounted(async () => {
  const response = await HttpUtils.get<Partial<AuthMethods>>('api/auth-meta')
  if (response.success && response.obj) {
    authMethods.value = { ...authMethods.value, ...response.obj }
  }
})

const login = async (): Promise<void> => {
  if (loading.value) {
    return
  }
  const result = await form.value?.validate()
  if (result && !result.valid) {
    return
  }
  if (username.value === '' || password.value === '') {
    return
  }

  loading.value = true
  try {
    const response = await HttpUtils.post<LoginResponse>('api/login', {
      user: username.value,
      pass: password.value,
      otp: otp.value,
    })
    if (!response.success) {
      return
    }
    if (response.obj?.requires2FA) {
      requires2FA.value = true
      return
    }
    requires2FA.value = false
    otp.value = ''
    await router.replace('/')
  } finally {
    loading.value = false
  }
}

const oidcLogin = async (): Promise<void> => {
  if (loading.value) {
    return
  }
  loading.value = true
  try {
    const response = await HttpUtils.get<OidcStartResponse>('api/oidc-start')
    if (response.success && response.obj?.url) {
      const safeUrl = parseSafeHttpUrl(response.obj.url)
      if (!safeUrl) {
        push.error({
          title: i18n.global.t('failed'),
          message: i18n.global.t('error.invalidData'),
        })
        return
      }
      window.location.assign(safeUrl)
    }
  } finally {
    loading.value = false
  }
}

const passkeyLogin = async (): Promise<void> => {
  if (loading.value) {
    return
  }
  const trimmedUser = username.value.trim()
  if (!trimmedUser) {
    return
  }

  if (!window.PublicKeyCredential || !navigator.credentials?.get) {
    push.error({
      title: i18n.global.t('failed'),
      message: i18n.global.t('security.webauthnFailed'),
    })
    return
  }

  loading.value = true
  try {
    await loginWithPasskey(trimmedUser)
    await router.replace('/')
  } catch (e: unknown) {
    const err = e as { name?: string; message?: string } | null
    const message =
      err?.name === 'NotAllowedError'
        ? i18n.global.t('security.loginCancelled')
        : err?.message || i18n.global.t('security.webauthnFailed')
    push.error({
      title: i18n.global.t('failed'),
      message,
    })
  } finally {
    loading.value = false
  }
}

const onSelectLocale = async (code: string): Promise<void> => {
  await changeLocale(code)
}

const onSelectTheme = (next: ThemeMode): void => {
  setTheme(next)
}
</script>

<style scoped>
.sui-login-shell {
  min-block-size: 100vh;
  min-block-size: 100dvh;
  display: flex;
  flex-direction: column;
}

.sui-login-topbar {
  flex: 0 0 auto;
}

.sui-login-stage {
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  padding-block: var(--sui-space-4, 16px) 56px;
  padding-inline: var(--sui-space-4, 16px);
}

.sui-login-card {
  inline-size: 100%;
  max-inline-size: 420px;
  padding-block: 32px;
  padding-inline: 28px;
  box-shadow: var(--sui-shadow-card);
}

.sui-login-title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: -0.01em;
  color: rgb(var(--v-theme-on-surface));
}

.sui-login-subtitle {
  font-size: 0.875rem;
  line-height: 1.4;
}

.sui-login-submit {
  text-transform: none;
}

@media (width < 600px) {
  .sui-login-card {
    padding-block: var(--sui-space-6, 24px);
    padding-inline: var(--sui-space-5, 20px);
  }
}
</style>
