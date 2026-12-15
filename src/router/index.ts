import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { usePolling } from '@/composables/usePolling'
import { api } from '@/plugins/api'
import { normalizeResponse } from '@/plugins/response'
import { useDataStore } from '@/store/modules/data'

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'pages.login',
    component: () => import('@/views/Login.vue'),
  },
  {
    path: '/',
    component: () => import('@/layouts/default/Default.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '/',
        name: 'pages.home',
        component: () => import('@/views/Home.vue'),
      },
      {
        path: '/inbounds',
        name: 'pages.inbounds',
        component: () => import('@/views/Inbounds.vue'),
      },
      {
        path: '/clients',
        name: 'pages.clients',
        component: () => import('@/views/Clients.vue'),
      },
      {
        path: '/outbounds',
        name: 'pages.outbounds',
        component: () => import('@/views/Outbounds.vue'),
      },
      {
        path: '/services',
        name: 'pages.services',
        component: () => import('@/views/Services.vue'),
      },
      {
        path: '/endpoints',
        name: 'pages.endpoints',
        component: () => import('@/views/Endpoints.vue'),
      },
      {
        path: '/config',
        name: 'pages.config',
        component: () => import('@/views/CoreConfig.vue'),
      },
      {
        path: '/tls',
        name: 'pages.tls',
        component: () => import('@/views/Tls.vue'),
      },
      {
        path: '/analytics',
        name: 'pages.analytics',
        component: () => import('@/views/Analytics.vue'),
      },
      {
        path: '/logs',
        redirect: '/analytics',
      },
      {
        path: '/nodes',
        name: 'pages.nodes',
        component: () => import('@/views/Nodes.vue'),
      },
      {
        path: '/domains',
        name: 'pages.domains',
        component: () => import('@/views/Domains.vue'),
      },
      {
        path: '/admins',
        name: 'pages.admins',
        component: () => import('@/views/Admins.vue'),
      },
      {
        path: '/settings',
        name: 'pages.settings',
        component: () => import('@/views/SettingsTools.vue'),
      },
      { path: '/basics', redirect: { path: '/config', query: { tab: 'basics' } } },
      { path: '/dns', redirect: { path: '/config', query: { tab: 'dns' } } },
      { path: '/rules', redirect: { path: '/config', query: { tab: 'route' } } },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
]

const historyBase = typeof window !== 'undefined' ? window.BASE_URL : undefined

/**
 * Application Vue Router instance using HTML5 history under `window.BASE_URL`.
 */
export const router = createRouter({
  history: createWebHistory(historyBase),
  routes,
})

const dataPoller = usePolling(
  async (signal: AbortSignal) => {
    await useDataStore().loadData(signal)
  },
  {
    intervalMs: 10000,
    immediate: true,
    pauseWhenHidden: true,
  },
)

/**
 * Starts visibility-aware background polling of `api/load`.
 */
export const startDataPolling = (): void => {
  dataPoller.start()
}

/**
 * Stops background polling, aborts any in-flight poll request, and optionally resets store state.
 */
export const stopDataPolling = (clearStore = false): void => {
  dataPoller.stop()
  if (clearStore) {
    try {
      useDataStore().resetSession()
    } catch {
      // Pinia may not be initialized yet in isolated test contexts
    }
  }
}

const checkAuthenticated = async (): Promise<boolean> => {
  try {
    const response = await api.get<unknown>('api/auth-check')
    const normalized = normalizeResponse<{ authenticated?: boolean }>(response.data)
    return normalized.success && normalized.obj?.authenticated === true
  } catch {
    return false
  }
}

router.beforeEach(async (to) => {
  const requiresAuth = to.matched.some((route) => route.meta.requiresAuth)
  const isAuthenticated = await checkAuthenticated()

  // If the route requires authentication and the user is not authenticated, redirect to /login
  if (requiresAuth && !isAuthenticated) {
    stopDataPolling(true)
    return '/login'
  }
  if (to.path === '/login' && isAuthenticated) {
    // If already authenticated and visiting /login, redirect to '/'
    return '/'
  }

  // Load default data only when authenticated and off the login page
  if (isAuthenticated && to.path !== '/login') {
    startDataPolling()
  } else {
    stopDataPolling(true)
  }
  return true
})
