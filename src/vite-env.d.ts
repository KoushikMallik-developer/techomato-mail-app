/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Absolute API base, e.g. https://api.tmail.techomato.com/api/v1. Empty in dev (Vite proxy). */
  readonly VITE_API_BASE_URL?: string
  /** Domain shown after usernames. */
  readonly VITE_MAIL_DOMAIN?: string
}
