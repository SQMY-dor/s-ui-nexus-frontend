import { i18n } from '@/locales'

/**
 * Deep structural comparison utility used for detecting unsaved config edits.
 */
export const FindDiff = {
  /** Recursively compares two unknown values, ignoring keys with `undefined` values on plain objects. */
  deepCompare(obj1: unknown, obj2: unknown): boolean {
    if (obj1 === obj2) {
      return true
    }

    if (
      typeof obj1 === 'number' &&
      typeof obj2 === 'number' &&
      Number.isNaN(obj1) &&
      Number.isNaN(obj2)
    ) {
      return true
    }

    // Check if the types of both objects are the same
    if (typeof obj1 !== typeof obj2) {
      return false
    }

    // Never treat an Array as equal to a plain object
    const isArr1 = Array.isArray(obj1)
    const isArr2 = Array.isArray(obj2)
    if (isArr1 !== isArr2) {
      return false
    }

    // Check if both objects are arrays
    if (isArr1 && isArr2) {
      if (obj1.length !== obj2.length) {
        return false
      }

      for (let i = 0; i < obj1.length; i++) {
        if (!this.deepCompare(obj1[i], obj2[i])) {
          return false
        }
      }
      return true
    }

    // Check if both objects are plain objects
    if (typeof obj1 === 'object' && typeof obj2 === 'object' && obj1 !== null && obj2 !== null) {
      const rec1 = obj1 as Record<string, unknown>
      const rec2 = obj2 as Record<string, unknown>
      const keys1 = Object.keys(rec1).filter((key) => rec1[key] !== undefined)
      const keys2 = Object.keys(rec2).filter((key) => rec2[key] !== undefined)

      if (keys1.length !== keys2.length) {
        return false
      }

      for (const key of keys1) {
        if (!keys2.includes(key) || !this.deepCompare(rec1[key], rec2[key])) {
          return false
        }
      }
      return true
    }

    // Check primitive values
    return obj1 === obj2
  },
}

const ONE_KB = 1024
const ONE_MB = ONE_KB * 1024
const ONE_GB = ONE_MB * 1024
const ONE_TB = ONE_GB * 1024
const ONE_PB = ONE_TB * 1024

/**
 * Localized human-readable formatters for byte sizes, packet counts, durations, and expiries.
 */
export const HumanReadable = {
  /** Formats a byte count using binary (1024-based) localized units. */
  sizeFormat(size: number, fix = 2): string {
    if (!Number.isFinite(size) || size <= 0) {
      return '-'
    }
    if (size < ONE_KB) {
      return size.toFixed(0) + ' ' + i18n.global.t('stats.B')
    } else if (size < ONE_MB) {
      return (size / ONE_KB).toFixed(fix) + ' ' + i18n.global.t('stats.KB')
    } else if (size < ONE_GB) {
      return (size / ONE_MB).toFixed(fix) + ' ' + i18n.global.t('stats.MB')
    } else if (size < ONE_TB) {
      return (size / ONE_GB).toFixed(fix) + ' ' + i18n.global.t('stats.GB')
    } else if (size < ONE_PB) {
      return (size / ONE_TB).toFixed(fix) + ' ' + i18n.global.t('stats.TB')
    } else {
      return (size / ONE_PB).toFixed(fix) + ' ' + i18n.global.t('stats.PB')
    }
  },

  /** Formats a packet count using decimal (1000-based) localized units. */
  packetFormat(size: number, fix = 2): string {
    if (!Number.isFinite(size) || size <= 0) {
      return '-'
    }
    if (size < 1000) {
      return size.toFixed(0) + ' ' + i18n.global.t('stats.p')
    } else if (size < 1000000) {
      return (size / 1000).toFixed(fix) + ' ' + i18n.global.t('stats.Kp')
    } else if (size < 1000000000) {
      return (size / 1000000).toFixed(fix) + ' ' + i18n.global.t('stats.Mp')
    } else {
      return (size / 1000000000).toFixed(fix) + ' ' + i18n.global.t('stats.Gp')
    }
  },

  /** Formats a duration in seconds into a compact localized string. */
  formatSecond(second: number): string {
    if (!Number.isFinite(second) || second <= 0) {
      return '-'
    }
    if (second < 60) {
      return second.toFixed(0) + i18n.global.t('date.s')
    } else if (second < 3600) {
      return (second / 60).toFixed(0) + i18n.global.t('date.m')
    } else if (second < 3600 * 24) {
      return (second / 3600).toFixed(0) + i18n.global.t('date.h')
    }
    const day = Math.floor(second / 3600 / 24)
    const remain = Math.floor(second / 3600 - day * 24)
    return (
      day + i18n.global.t('date.d') + (remain > 0 ? ' ' + remain + i18n.global.t('date.h') : '')
    )
  },

  /** Formats remaining whole days until a Unix expiry timestamp (0 = unlimited). */
  remainedDays(exp: number): string {
    if (!Number.isFinite(exp)) {
      return '-'
    }
    if (exp === 0) {
      return i18n.global.t('unlimited')
    }
    const now = Date.now() / 1000
    if (exp < now) {
      return i18n.global.t('date.expired')
    }
    return Math.floor((exp - now) / (3600 * 24)) + ' ' + i18n.global.t('date.d')
  },
}
