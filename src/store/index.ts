import { createPinia, type Pinia } from 'pinia'

/**
 * Shared Pinia store registry installed on the root Vue application.
 */
export const pinia: Pinia = createPinia()
