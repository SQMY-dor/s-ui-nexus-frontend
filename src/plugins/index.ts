import { createNotivue } from 'notivue'
import { type App } from 'vue'
import { i18n } from '@/locales'
import { router } from '@/router'
import { pinia } from '@/store'
import { vuetify } from './vuetify'

const notivue = createNotivue({
  position: 'bottom-center',
  limit: 4,
  enqueue: false,
  avoidDuplicates: true,
  notifications: {
    global: {
      duration: 3000,
    },
  },
})

/**
 * Installs all core application plugins (Vuetify, Pinia, Router, Vue I18n, and Notivue)
 * onto the root Vue application instance.
 */
export function registerPlugins(app: App): void {
  app.use(vuetify).use(pinia).use(router).use(i18n).use(notivue)
}
