import { getCurrentScope, onScopeDispose, readonly, ref, type Ref } from 'vue'

/**
 * Configuration options for {@link usePolling}.
 */
export interface UsePollingOptions {
  /** Polling interval in milliseconds. Must be > 0. */
  intervalMs: number
  /** Whether `start()` immediately executes a fetch before scheduling the next tick. Default `true`. */
  immediate?: boolean
  /** Whether polling pauses and aborts in-flight work when the document is hidden. Default `true`. */
  pauseWhenHidden?: boolean
  /** Optional error handler for non-abort failures thrown by the polling task. */
  onError?: (error: unknown) => void
}

/**
 * Controller returned by {@link usePolling}.
 */
export interface UsePollingController {
  isRunning: Readonly<Ref<boolean>>
  isFetching: Readonly<Ref<boolean>>
  start: () => void
  stop: () => void
  trigger: () => Promise<void>
}

function isAbortError(error: unknown): boolean {
  if (error === null || typeof error !== 'object') {
    return false
  }
  const candidate = error as { name?: unknown; code?: unknown }
  return (
    candidate.name === 'AbortError' ||
    candidate.name === 'CanceledError' ||
    candidate.code === 'ERR_CANCELED'
  )
}

function isDocumentHidden(): boolean {
  return typeof document !== 'undefined' && document.visibilityState === 'hidden'
}

/**
 * Visibility-aware polling composable with `AbortController` cancellation on
 * stop, tab hide, or scope disposal, preventing overlapping executions.
 */
export function usePolling(
  task: (signal: AbortSignal) => Promise<void> | void,
  options: UsePollingOptions,
): UsePollingController {
  const intervalMs = Math.max(100, Math.trunc(options.intervalMs))
  const immediate = options.immediate ?? true
  const pauseWhenHidden = options.pauseWhenHidden ?? true

  const isRunning = ref<boolean>(false)
  const isFetching = ref<boolean>(false)

  let timerId: ReturnType<typeof setTimeout> | undefined
  let controller: AbortController | null = null
  let visibilityListening = false

  const clearScheduled = (): void => {
    if (timerId !== undefined) {
      clearTimeout(timerId)
      timerId = undefined
    }
  }

  const abortInFlight = (): void => {
    if (controller) {
      controller.abort()
      controller = null
    }
  }

  const scheduleNext = (): void => {
    clearScheduled()
    if (!isRunning.value) {
      return
    }
    if (pauseWhenHidden && isDocumentHidden()) {
      return
    }
    timerId = setTimeout(() => {
      timerId = undefined
      void runOnce()
    }, intervalMs)
  }

  const runOnce = async (): Promise<void> => {
    if (isFetching.value) {
      return
    }
    if (pauseWhenHidden && isDocumentHidden()) {
      return
    }
    const nextController = new AbortController()
    controller = nextController
    isFetching.value = true
    try {
      await task(nextController.signal)
    } catch (error: unknown) {
      if (!nextController.signal.aborted && !isAbortError(error)) {
        options.onError?.(error)
      }
    } finally {
      if (controller === nextController) {
        controller = null
      }
      isFetching.value = false
      if (isRunning.value) {
        scheduleNext()
      }
    }
  }

  const handleVisibilityChange = (): void => {
    if (!isRunning.value || !pauseWhenHidden) {
      return
    }
    if (isDocumentHidden()) {
      clearScheduled()
      abortInFlight()
    } else {
      void runOnce()
    }
  }

  const attachVisibilityListener = (): void => {
    if (!pauseWhenHidden || visibilityListening || typeof document === 'undefined') {
      return
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    visibilityListening = true
  }

  const detachVisibilityListener = (): void => {
    if (!visibilityListening || typeof document === 'undefined') {
      return
    }
    document.removeEventListener('visibilitychange', handleVisibilityChange)
    visibilityListening = false
  }

  const start = (): void => {
    if (isRunning.value) {
      return
    }
    isRunning.value = true
    attachVisibilityListener()
    if (pauseWhenHidden && isDocumentHidden()) {
      return
    }
    if (immediate) {
      void runOnce()
    } else {
      scheduleNext()
    }
  }

  const stop = (): void => {
    isRunning.value = false
    clearScheduled()
    abortInFlight()
    detachVisibilityListener()
  }

  const trigger = async (): Promise<void> => {
    clearScheduled()
    await runOnce()
  }

  if (getCurrentScope()) {
    onScopeDispose(() => {
      stop()
    })
  }

  return {
    isRunning: readonly(isRunning),
    isFetching: readonly(isFetching),
    start,
    stop,
    trigger,
  }
}
