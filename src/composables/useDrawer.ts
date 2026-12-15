import { computed, ref, watch, type ComputedRef, type Ref } from 'vue'
import { useDisplay } from 'vuetify'
import { getStorageBoolean, setStorageItem } from './useStorage'

/** Storage key for desktop navigation drawer rail preference. */
export const DRAWER_RAIL_STORAGE_KEY = 'sui-drawer-rail'

/** Viewport width threshold below which the drawer switches to temporary mobile mode. */
export const MOBILE_BREAKPOINT_PX = 960

/**
 * Reads the persisted desktop rail state from `localStorage['sui-drawer-rail']`,
 * safely degrading to `false` on corrupt or missing values.
 */
export function readStoredRail(): boolean {
  return getStorageBoolean(DRAWER_RAIL_STORAGE_KEY, false)
}

/**
 * Reactive navigation drawer controller returned by {@link useDrawer}.
 */
export interface UseDrawerReturn {
  isMobile: ComputedRef<boolean>
  open: Ref<boolean>
  rail: Ref<boolean>
  isRail: ComputedRef<boolean>
  setOpen: (value: boolean) => void
  toggleOpen: () => void
  setRail: (value: boolean) => void
  toggleRail: () => void
}

/**
 * Manages responsive navigation drawer open state and persisted desktop rail state.
 */
export function useDrawer(mobileBreakpoint = MOBILE_BREAKPOINT_PX): UseDrawerReturn {
  const { width } = useDisplay()
  const isMobile = computed<boolean>(() => width.value < mobileBreakpoint)

  const open = ref<boolean>(!isMobile.value)
  const rail = ref<boolean>(readStoredRail())
  const isRail = computed<boolean>(() => !isMobile.value && rail.value)

  const setOpen = (value: boolean): void => {
    open.value = value
  }

  const toggleOpen = (): void => {
    open.value = !open.value
  }

  const setRail = (value: boolean): void => {
    rail.value = value
    setStorageItem(DRAWER_RAIL_STORAGE_KEY, String(value))
  }

  const toggleRail = (): void => {
    setRail(!rail.value)
  }

  watch(
    isMobile,
    (mobile) => {
      open.value = !mobile
    },
    { immediate: true },
  )

  return {
    isMobile,
    open,
    rail,
    isRail,
    setOpen,
    toggleOpen,
    setRail,
    toggleRail,
  }
}
