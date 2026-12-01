import { api } from '@/lib/api'
import type { DeviceSession, LoginEvent, Profile, SessionResponse, User } from './types'

export type UserUpdate = Partial<Pick<User, 'full_name' | 'phone'> & Profile>

export const authApi = {
  login: (identifier: string, password: string) =>
    api.post<SessionResponse>('/auth/login', { identifier, password }).then((r) => r.data),
  session: () => api.get<SessionResponse>('/auth/session').then((r) => r.data),
  logout: () => api.post('/auth/logout'),
  forgotPassword: (identifier: string) => api.post('/auth/forgot-password', { identifier }),
  resetPassword: (token: string, password: string) =>
    api.post('/auth/reset-password', { token, password, confirm_password: password }),
  /** The setup link from "your account is ready": verifies the account and sets the first password. */
  activate: (token: string, password: string) => api.post('/auth/activate', { token, password, confirm_password: password }),
  changePassword: (current_password: string, new_password: string) =>
    api.post('/auth/change-password', { current_password, new_password, sign_out_other_sessions: true }),
  sessions: () => api.get<DeviceSession[]>('/auth/sessions').then((r) => r.data),
  revokeSession: (id: string) => api.delete(`/auth/sessions/${id}`),
  revokeOtherSessions: () => api.post('/auth/sessions/revoke-others'),
  loginHistory: () => api.get<LoginEvent[]>('/auth/login-history').then((r) => r.data),
  updateMe: (body: UserUpdate) => api.patch<User>('/users/me', body).then((r) => r.data),
  deleteMe: (password: string) => api.delete('/users/me', { data: { password } }),
}
