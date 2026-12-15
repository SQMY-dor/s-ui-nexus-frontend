import axios, { type AxiosInstance } from 'axios'

/**
 * Resolves the panel base URL injected by the Go backend HTML template,
 * falling back to `'./'` when running outside a browser or without `BASE_URL`.
 */
export function getBaseUrl(): string {
  if (
    typeof window !== 'undefined' &&
    typeof window.BASE_URL === 'string' &&
    window.BASE_URL.length > 0
  ) {
    return window.BASE_URL
  }
  return './'
}

/**
 * Shared Axios client pre-configured with panel base URL and CSRF-safe headers.
 */
export const api: AxiosInstance = axios.create({
  baseURL: getBaseUrl(),
  headers: {
    common: { 'X-Requested-With': 'XMLHttpRequest' },
    post: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
  },
})
