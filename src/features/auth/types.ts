export type Theme = 'system' | 'light' | 'dark'
export type Density = 'default' | 'comfortable' | 'compact'

export interface Profile {
  display_name: string | null
  timezone: string
  language: string
  theme: Theme
  density: Density
  signature_html: string | null
  page_size: 25 | 50 | 100
}

export interface User {
  id: string
  username: string
  email: string
  full_name: string
  recovery_email: string
  phone: string | null
  role: 'user' | 'admin' | 'super_admin'
  status: 'pending_verification' | 'active' | 'suspended' | 'deleted'
  mailbox_status: 'not_provisioned' | 'pending' | 'ready' | 'failed' | 'disabled'
  mailbox_quota_mb?: number | null
  daily_send_limit?: number | null
  sending_disabled?: boolean
  created_at: string
  profile: Profile
}

export interface SessionResponse {
  user: User
  csrf_token: string
}

export interface DeviceSession {
  id: string
  ip: string | null
  user_agent: string | null
  created_at: string
  last_seen_at: string
  current: boolean
}

export interface LoginEvent {
  action: 'login.succeeded' | 'login.failed'
  ip: string | null
  user_agent: string | null
  created_at: string
}
