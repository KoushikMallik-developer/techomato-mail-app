import type { User } from '@/features/auth/types'
import { mailApi } from '@/features/mail/mailApi'

export interface AdminStats {
  users_by_status: Record<string, number>
  mailboxes_by_status: Record<string, number>
  sends_24h: Record<string, number>
  recipients_24h: number
  signups_7d: number
  active_sessions: number
}

export interface AdminSession {
  id: string
  ip: string | null
  user_agent: string | null
  created_at: string
  last_seen_at: string
}

export interface AdminUser extends User {
  mailbox_error: string | null
  last_login_at: string | null
  sessions: AdminSession[]
  sent_today: number
}

export interface AdminUserUpdate {
  status?: 'active' | 'suspended'
  role?: User['role']
  mailbox_quota_mb?: number | null
  daily_send_limit?: number | null
  sending_disabled?: boolean
  reason?: string
}

export interface AuditEntry {
  id: number
  action: string
  actor_user_id: string | null
  actor_email: string | null
  target_type: string | null
  target_id: string | null
  ip: string | null
  user_agent: string | null
  meta: Record<string, unknown>
  created_at: string
}

export interface AbuseReport {
  top_senders: { user_id: string; email: string; sending_disabled: boolean; messages: number; recipients: number; failed: number }[]
  failed_logins_24h: number
  recent_failures: { at: string; sender: string; error: string | null; recipients: number }[]
}

export interface Invite {
  id: string
  note: string
  state: 'active' | 'used' | 'expired' | 'revoked'
  created_at: string
  expires_at: string
  created_by_email: string | null
  used_by_email: string | null
  used_at: string | null
}

const adminApi = mailApi.enhanceEndpoints({ addTagTypes: ['AdminUsers', 'AdminUser', 'Audit', 'Invites'] }).injectEndpoints({
  endpoints: (b) => ({
    adminStats: b.query<AdminStats, void>({ query: () => ({ url: '/admin/stats' }), providesTags: ['AdminUsers'] }),
    adminUsers: b.query<{ items: User[]; total: number }, { q?: string; limit: number; offset: number }>({
      query: (params) => ({ url: '/admin/users', params }),
      providesTags: ['AdminUsers'],
    }),
    adminUser: b.query<AdminUser, string>({ query: (id) => ({ url: `/admin/users/${id}` }), providesTags: ['AdminUser'] }),
    adminUpdateUser: b.mutation<AdminUser, { id: string } & AdminUserUpdate>({
      query: ({ id, ...data }) => ({ url: `/admin/users/${id}`, method: 'patch', data }),
      invalidatesTags: ['AdminUsers', 'AdminUser', 'Audit'],
    }),
    adminRetryProvisioning: b.mutation<void, string>({
      query: (id) => ({ url: `/admin/users/${id}/retry-provisioning`, method: 'post' }),
      invalidatesTags: ['AdminUsers', 'AdminUser', 'Audit'],
    }),
    adminRevokeSessions: b.mutation<void, string>({
      query: (id) => ({ url: `/admin/users/${id}/revoke-sessions`, method: 'post' }),
      invalidatesTags: ['AdminUser', 'Audit'],
    }),
    adminAudit: b.query<{ items: AuditEntry[]; total: number }, { user_id?: string; action?: string; limit: number; offset: number }>({
      query: (params) => ({ url: '/admin/audit', params }),
      providesTags: ['Audit'],
    }),
    adminAbuse: b.query<AbuseReport, number>({ query: (hours) => ({ url: '/admin/abuse', params: { hours } }) }),
    adminInvites: b.query<{ mode: 'open' | 'invite' | 'closed'; items: Invite[] }, void>({
      query: () => ({ url: '/admin/invites' }),
      providesTags: ['Invites'],
    }),
    // The link carries the only copy of the token: the API stores a hash and never returns it again.
    adminCreateInvite: b.mutation<Invite & { link: string }, { note: string; expires_days?: number }>({
      query: (data) => ({ url: '/admin/invites', method: 'post', data }),
      invalidatesTags: ['Invites', 'Audit'],
    }),
    adminSetRegistration: b.mutation<{ mode: 'open' | 'invite' }, 'open' | 'invite'>({
      query: (mode) => ({ url: '/admin/registration', method: 'put', data: { mode } }),
      invalidatesTags: ['Invites', 'Audit'],
    }),
    adminRevokeInvite: b.mutation<void, string>({
      query: (id) => ({ url: `/admin/invites/${id}`, method: 'delete' }),
      invalidatesTags: ['Invites', 'Audit'],
    }),
  }),
})

export const {
  useAdminStatsQuery,
  useAdminUsersQuery,
  useAdminUserQuery,
  useAdminUpdateUserMutation,
  useAdminRetryProvisioningMutation,
  useAdminRevokeSessionsMutation,
  useAdminAuditQuery,
  useAdminAbuseQuery,
  useAdminInvitesQuery,
  useAdminCreateInviteMutation,
  useAdminRevokeInviteMutation,
  useAdminSetRegistrationMutation,
} = adminApi
