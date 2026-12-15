/**
 * main.ts
 *
 * Preloads the active locale chunk when non-English, registers all core
 * plugins, and mounts the root S-UI Nexus Vue application.
 */

import 'notivue/notification.css'
import 'notivue/animations.css'
import '@/styles/design-system.scss'

import { createApp, defineAsyncComponent, ref } from 'vue'
import JsonObjectEditor from '@/components/JsonObjectEditor.vue'
import { DEFAULT_LOCALE, getInitialLocale, loadLocale } from '@/locales'
import { registerPlugins } from '@/plugins'
import App from './App.vue'

// The date picker pulls in moment + moment-jalaali; load it only when a page
// actually renders one so it stays out of the login bundle.
const DatePicker = defineAsyncComponent(() => import('vue3-persian-datetime-picker'))

async function bootstrap(): Promise<void> {
  const initialLocale = getInitialLocale()
  if (initialLocale !== DEFAULT_LOCALE) {
    await loadLocale(initialLocale)
  }

  const loading = ref<boolean>(false)
  const app = createApp(App)
  app.provide('loading', loading)

  registerPlugins(app)

  app
    .component('DatePicker', DatePicker)
    .component('JsonObjectEditor', JsonObjectEditor)
    .mount('#app')
}

void bootstrap()
