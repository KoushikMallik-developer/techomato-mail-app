import { api } from '@/lib/api'
import type { DeviceSession, LoginEvent, Profile, SessionResponse, User } from './types'

export interface RegisterPayload {
  full_name: string
  username: string
  password: string
  confirm_password: string
  recovery_email: string
  phone?: string
  accept_terms: boolean
  invite_token?: string | null
}

export type RegistrationMode = 'open' | 'invite' | 'closed'

export type UserUpdate = Partial<Pick<User, 'full_name' | 'phone'> & Profile>

export const authApi = {
  availability: (username: string) =>
    api
      .get<{ username: string; address: string; available: boolean; reason: string | null }>('/auth/availability', {
        params: { username },
      })
      .then((r) => r.data),
  registration: (invite: string | null) =>
    api
      .get<{ mode: RegistrationMode; invite_valid: boolean | null }>('/auth/registration', {
        params: invite ? { invite } : {},
      })
      .then((r) => r.data),
  register: (body: RegisterPayload) => api.post<{ message: string }>('/auth/register', body).then((r) => r.data),
  verifyEmail: (token: string) => api.post<{ message: string }>('/auth/verify-email', { token }).then((r) => r.data),
  resendVerification: (identifier: string) => api.post('/auth/resend-verification', { identifier }),
  login: (identifier: string, password: string) =>
    api.post<SessionResponse>('/auth/login', { identifier, password }).then((r) => r.data),
  session: () => api.get<SessionResponse>('/auth/session').then((r) => r.data),
  logout: () => api.post('/auth/logout'),
  forgotPassword: (identifier: string) => api.post('/auth/forgot-password', { identifier }),
  resetPassword: (token: string, password: string) =>
    api.post('/auth/reset-password', { token, password, confirm_password: password }),
  changePassword: (current_password: string, new_password: string) =>
    api.post('/auth/change-password', { current_password, new_password, sign_out_other_sessions: true }),
  sessions: () => api.get<DeviceSession[]>('/auth/sessions').then((r) => r.data),
  revokeSession: (id: string) => api.delete(`/auth/sessions/${id}`),
  revokeOtherSessions: () => api.post('/auth/sessions/revoke-others'),
  loginHistory: () => api.get<LoginEvent[]>('/auth/login-history').then((r) => r.data),
  updateMe: (body: UserUpdate) => api.patch<User>('/users/me', body).then((r) => r.data),
  deleteMe: (password: string) => api.delete('/users/me', { data: { password } }),
}
