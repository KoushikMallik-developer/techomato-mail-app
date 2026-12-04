import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'

/**
 * One Axios instance for the whole app.
 * - Cookies carry auth (HttpOnly), so JS never sees the tokens.
 * - X-Requested-With forces a CORS preflight on writes (CSRF layer 1).
 * - X-CSRF-Token is the per-session token from login/refresh/session (CSRF layer 2).
 * - A 401 triggers one shared refresh, then the original request is retried.
 */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  withCredentials: true,
  headers: { 'X-Requested-With': 'Techomato Email' },
  timeout: 20000,
})

export interface ApiErrorBody {
  error: { code: string; message: string; details?: { field: string; message: string }[] | null }
}

let csrfToken: string | null = null
let onSessionExpired: () => void = () => {}
let refreshing: Promise<void> | null = null

export const setCsrfToken = (token: string | null) => {
  csrfToken = token
}
export const setSessionExpiredHandler = (fn: () => void) => {
  onSessionExpired = fn
}

const NO_REFRESH = ['/auth/login', '/auth/refresh', '/auth/logout']

api.interceptors.request.use((config) => {
  if (csrfToken && config.method && !['get', 'head', 'options'].includes(config.method)) {
    config.headers.set('X-CSRF-Token', csrfToken)
  }
  return config
})

api.interceptors.response.use(undefined, async (error: AxiosError<ApiErrorBody>) => {
  const original = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined
  if (error.response?.status !== 401 || !original || original._retried || NO_REFRESH.some((p) => original.url?.endsWith(p))) {
    throw error
  }
  original._retried = true
  try {
    // Many requests can 401 at once; they all wait on the same refresh.
    refreshing ??= api
      .post<{ csrf_token: string }>('/auth/refresh')
      .then((r) => setCsrfToken(r.data.csrf_token))
      .catch((e: AxiosError<ApiErrorBody>) => {
        // Another tab refreshed first; the browser already has the new cookies.
        if (e.response?.data?.error?.code !== 'refresh_raced') throw e
      })
      .finally(() => {
        refreshing = null
      })
    await refreshing
  } catch (e) {
    if (isOutage(e)) throw e // the session may be fine; the server just can't say
    onSessionExpired()
    throw error
  }
  return api(original)
})

/** No answer, or the server's own failure: says nothing about whether we are signed in. */
export function isOutage(e: unknown): boolean {
  if (!axios.isAxiosError(e)) return false
  const status = e.response?.status
  return !status || status >= 500 || status === 429
}

/** Human-readable message for any thrown value. */
export function errorMessage(e: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError<ApiErrorBody>(e)) {
    if (!e.response) return "Can't reach Techomato Email. Check your connection."
    const body = e.response.data?.error
    if (body?.details?.length) return body.details[0].message.replace(/^Value error, /, '')
    return body?.message ?? fallback
  }
  return fallback
}

export function errorCode(e: unknown): string | undefined {
  return axios.isAxiosError<ApiErrorBody>(e) ? e.response?.data?.error?.code : undefined
}
