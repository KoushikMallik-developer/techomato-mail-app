import { LoadError } from '@/components/ui/LoadError'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertTriangle, ArrowLeft, ChevronLeft, ChevronRight, LayoutDashboard, type LucideIcon, Mail, MailCheck, Megaphone, MonitorSmartphone, ScrollText, Send, ShieldAlert, ShieldCheck, UserPlus, Users2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, NavLink, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/store'
import { AccountMenu } from '@/components/layout/AccountMenu'
import { Avatar } from '@/components/ui/Avatar'
import { Button, IconButton } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Logo } from '@/components/ui/Logo'
import { parseAddresses } from '@/components/compose/RecipientInput'
import { MessageFrame } from '@/components/mail/MessageFrame'
import { TextField, fieldClass } from '@/components/ui/TextField'
import {
  type AdminUserUpdate,
  useAdminAbuseQuery,
  useAdminAuditQuery,
  useAdminCreateUserMutation,
  useAdminResendSetupMutation,
  useAdminLaunchPreviewQuery,
  useAdminSendLaunchMutation,
  useAdminRetryProvisioningMutation,
  useAdminRevokeSessionsMutation,
  useAdminStatsQuery,
  useAdminUpdateUserMutation,
  useAdminUserQuery,
  useAdminUsersQuery,
} from '@/features/admin/adminApi'
import { newUserSchema } from '@/features/auth/schemas'
import { showToast } from '@/features/ui/toastSlice'
import { useApplyTheme } from '@/hooks/useApplyTheme'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

const TABS: { id: string; label: string; hint: string; icon: LucideIcon }[] = [
  { id: 'overview', label: 'Overview', hint: 'Accounts, sessions and mail flow at a glance.', icon: LayoutDashboard },
  { id: 'users', label: 'Users', hint: 'Create accounts for employees, or find one to suspend, limit or inspect.', icon: Users2 },
  { id: 'announce', label: 'Launch email', hint: 'Send the Techomato Email launch announcement, signed by you, to chosen addresses.', icon: Megaphone },
  { id: 'audit', label: 'Audit log', hint: 'Every sign-in, admin action and account change.', icon: ScrollText },
  { id: 'abuse', label: 'Sending & abuse', hint: 'Top senders, failed sends and failed sign-ins.', icon: ShieldAlert },
]

const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—')
const th = 'bg-surface-3 px-4 py-2.5 text-left text-xs font-semibold text-fg-muted'
const td = 'px-4 py-2.5 text-sm text-fg'
const Muted = ({ children }: { children: React.ReactNode }) => <p className="px-6 py-8 text-sm text-fg-muted">{children}</p>

const STATUS_TONE: Record<string, string> = {
  active: 'bg-success/15 text-success',
  pending_verification: 'bg-star/20 text-fg',
  ready: 'bg-success/15 text-success',
  suspended: 'bg-error/15 text-error',
  failed: 'bg-error/15 text-error',
  disabled: 'bg-error/15 text-error',
}
const Pill = ({ value }: { value: string }) => (
  <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold ${STATUS_TONE[value] ?? 'bg-surface-2 text-fg-muted'}`}>{value.replace(/_/g, ' ')}</span>
)

/** Admin console: its own shell beside the mail UI. The API enforces every rule. */
export default function AdminPage() {
  const { tab = 'overview', id } = useParams()
  const theme = useAppSelector((s) => s.auth.user?.profile.theme ?? 'system')
  useDocumentTitle(`Admin: ${TABS.find((t) => t.id === tab)?.label ?? 'Overview'}`)
  useApplyTheme(theme)
  if (!TABS.some((t) => t.id === tab)) return <Navigate to="/admin/overview" replace />
  const current = TABS.find((t) => t.id === tab)!
  return (
    <div className="flex h-full flex-col bg-bg">
      <header className="flex h-14 shrink-0 items-center gap-3 bg-shell px-4 text-on-shell dark:border-b dark:border-divider">
        <Link to="/mail/inbox" aria-label="Back to Techomato Email" className="flex items-center gap-2 pointer-coarse:py-1.5">
          <Logo tone="shell" />
        </Link>
        <span className="flex items-center gap-1.5 rounded-md bg-shell-field px-2.5 py-1 text-sm font-semibold text-on-shell">
          <ShieldCheck className="size-4" aria-hidden /> Admin<span className="max-sm:hidden"> console</span>
        </span>
        <Link to="/mail/inbox" className="ml-auto hidden h-9 items-center gap-2 rounded-lg px-3 text-sm text-on-shell-muted hover:bg-shell-field-hover hover:text-on-shell sm:inline-flex pointer-coarse:h-11">
          <Mail className="size-4" aria-hidden /> Back to mail
        </Link>
        <div className="max-sm:ml-auto">
          <AccountMenu />
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <nav aria-label="Admin sections" className="flex shrink-0 gap-1 overflow-x-auto px-3 py-2 md:w-60 md:flex-col md:py-4">
          {TABS.map(({ id, label, icon: Icon }) => (
            <NavLink
              key={id}
              to={`/admin/${id}`}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-sm transition-colors pointer-coarse:py-3 ${
                  isActive ? 'bg-primary-container font-semibold text-fg' : 'text-fg hover:bg-hover'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={`size-[18px] ${isActive ? 'text-primary' : 'text-fg-muted'}`} aria-hidden />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <main tabIndex={0} className="mb-2 mr-2 min-h-0 flex-1 overflow-y-auto rounded-xl border border-divider bg-surface max-md:mx-2 md:mt-2">
          {!id && (
            <div className="border-b border-divider px-6 pb-4 pt-5">
              <h1 className="text-xl font-semibold text-fg">{current.label}</h1>
              <p className="mt-1 text-sm text-fg-muted">{current.hint}</p>
            </div>
          )}
          {tab === 'overview' && <Overview />}
          {tab === 'users' && (id ? <UserDetail id={id} /> : <Users />)}
          {tab === 'announce' && <Announce />}
          {tab === 'audit' && <Audit />}
          {tab === 'abuse' && <Abuse />}
        </main>
      </div>
    </div>
  )
}

function Stat({ label, value, hint, icon: Icon, tone = 'neutral' }: { label: string; value: number | string; hint?: string; icon: LucideIcon; tone?: 'neutral' | 'primary' | 'error' | 'success' }) {
  const tones = { neutral: 'bg-surface-2 text-fg-muted', primary: 'bg-primary-container text-primary', error: 'bg-error/12 text-error', success: 'bg-success/12 text-success' }
  return (
    <div className="flex gap-4 rounded-xl border border-divider bg-surface p-5">
      <span className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${tones[tone]}`}>
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-sm text-fg-muted">{label}</p>
        <p className="mt-0.5 text-2xl font-semibold tabular-nums text-fg">{typeof value === 'number' ? value.toLocaleString() : value}</p>
        {hint && <p className="mt-0.5 text-xs text-fg-muted">{hint}</p>}
      </div>
    </div>
  )
}

const BAR_TONE: Record<string, string> = { active: 'bg-success', ready: 'bg-success', suspended: 'bg-error', failed: 'bg-error', disabled: 'bg-error', pending: 'bg-star', pending_verification: 'bg-star' }

/** Status counts as one proportional bar plus a legend. */
function Breakdown({ title, data }: { title: string; data: Record<string, number> }) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1])
  const total = entries.reduce((n, [, v]) => n + v, 0)
  return (
    <section className="rounded-xl border border-divider bg-surface p-5">
      <h2 className="mb-3 text-sm font-semibold text-fg">{title}</h2>
      {entries.length === 0 ? (
        <p className="text-sm text-fg-muted">None</p>
      ) : (
        <>
          <div className="mb-4 flex h-2.5 overflow-hidden rounded-full bg-surface-2" aria-hidden>
            {entries.map(([k, v]) => (
              <span key={k} className={`h-full ${BAR_TONE[k] ?? 'bg-fg-subtle'} border-r-2 border-surface last:border-r-0`} style={{ width: `${(v / total) * 100}%` }} />
            ))}
          </div>
          <ul className="space-y-2">
            {entries.map(([k, v]) => (
              <li key={k} className="flex items-center gap-3 text-sm">
                <span className={`size-2.5 rounded-full ${BAR_TONE[k] ?? 'bg-fg-subtle'}`} aria-hidden />
                <span className="flex-1 text-fg">{k.replace(/_/g, ' ')}</span>
                <span className="tabular-nums text-fg-muted">{Math.round((v / total) * 100)}%</span>
                <span className="w-12 text-right font-semibold tabular-nums text-fg">{v.toLocaleString()}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

function Overview() {
  const { data, isLoading, refetch } = useAdminStatsQuery(undefined, { pollingInterval: 60_000 })
  if (isLoading) return <Muted>Loading…</Muted>
  if (!data) return <LoadError what="the statistics" onRetry={refetch} />
  const users = Object.values(data.users_by_status).reduce((a, b) => a + b, 0)
  return (
    <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4">
      <Stat icon={Users2} tone="primary" label="Accounts" value={users} hint={`${data.signups_7d} new this week`} />
      <Stat icon={MonitorSmartphone} label="Signed-in sessions" value={data.active_sessions} />
      <Stat icon={Send} tone="success" label="Messages sent (24 h)" value={data.sends_24h.accepted ?? 0} hint={`${data.recipients_24h.toLocaleString()} recipients`} />
      <Stat icon={AlertTriangle} tone={data.sends_24h.failed ? 'error' : 'neutral'} label="Failed sends (24 h)" value={data.sends_24h.failed ?? 0} />
      <div className="sm:col-span-2">
        <Breakdown title="Accounts by status" data={data.users_by_status} />
      </div>
      <div className="sm:col-span-2">
        <Breakdown title="Mailboxes by status" data={data.mailboxes_by_status} />
      </div>
    </div>
  )
}

const PAGE = 25

function Users() {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [offset, setOffset] = useState(0)
  const [creating, setCreating] = useState(false)
  const { data, currentData, isFetching, error, refetch } = useAdminUsersQuery({ q: q || undefined, limit: PAGE, offset })
  return (
    <div>
      <NewUserDialog open={creating} onClose={() => setCreating(false)} />
      <div className="flex flex-wrap items-center gap-2 border-b border-divider px-4 py-3">
        <Button onClick={() => setCreating(true)}>
          <UserPlus className="size-4" aria-hidden /> New user
        </Button>
        <input
          type="search"
          aria-label="Search users"
          placeholder="Search by name or email"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setOffset(0)
          }}
          className={`${fieldClass} w-full max-w-sm`}
        />
        {data && (
          <div className="ml-auto flex items-center text-xs text-fg-muted">
            <span className="px-2 tabular-nums">
              {data.total ? `${offset + 1}–${Math.min(offset + PAGE, data.total)} of ${data.total}` : '0'}
            </span>
            <IconButton label="Previous page" disabled={!offset} onClick={() => setOffset((o) => Math.max(0, o - PAGE))}>
              <ChevronLeft className="size-5" />
            </IconButton>
            <IconButton label="Next page" disabled={offset + PAGE >= data.total} onClick={() => setOffset((o) => o + PAGE)}>
              <ChevronRight className="size-5" />
            </IconButton>
          </div>
        )}
      </div>
      {error && !currentData && !isFetching && <LoadError what="the users" onRetry={refetch} />}
      <div className={`m-4 overflow-x-auto rounded-xl border border-divider ${error && !currentData ? 'hidden' : ''}`}>
        <table className={`stack-table w-full ${isFetching ? 'opacity-60' : ''}`}>
          <thead>
            <tr className="border-b border-divider">
              <th className={th}>User</th>
              <th className={th}>Role</th>
              <th className={th}>Account</th>
              <th className={th}>Mailbox</th>
              <th className={th}>Created</th>
            </tr>
          </thead>
          <tbody>
            {data?.items.map((u) => (
              <tr key={u.id} className="cursor-pointer border-b border-divider hover:bg-hover" onClick={() => navigate(`/admin/users/${u.id}`)}>
                <td className={td}>
                  <Link to={`/admin/users/${u.id}`} className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                    <Avatar name={u.full_name} className="size-8 text-sm" />
                    <span className="min-w-0">
                      <span className="block truncate">{u.full_name}</span>
                      <span className="block truncate text-xs text-fg-muted">{u.email}</span>
                    </span>
                  </Link>
                </td>
                <td className={td} data-label="Role">{u.role.replace('_', ' ')}</td>
                <td className={td} data-label="Account">
                  <Pill value={u.status} />
                </td>
                <td className={td} data-label="Mailbox">
                  <Pill value={u.mailbox_status} />
                </td>
                <td data-label="Created" className={`${td} whitespace-nowrap text-fg-muted`}>{when(u.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {isFetching && !currentData && <Muted>Loading…</Muted>}
      {currentData && !currentData.items.length && <Muted>No users match.</Muted>}
    </div>
  )
}

const DOMAIN = import.meta.env.VITE_MAIL_DOMAIN || 'techomato.com'

/** Accounts exist only by an admin's hand; the employee sets their own password from the emailed link. */
function NewUserDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const [create] = useAdminCreateUserMutation()
  const { register, handleSubmit, setError, reset, formState } = useForm({ resolver: zodResolver(newUserSchema) })
  const { errors, isSubmitting } = formState
  const close = () => {
    reset()
    onClose()
  }
  const submit = handleSubmit(async (v) => {
    const r = await create(v)
    if ('error' in r) {
      const { code = '', message } = r.error as { code?: string; message: string }
      if (code.startsWith('username_')) setError('username', { message })
      else if (code.startsWith('recovery_email')) setError('recovery_email', { message })
      else dispatch(showToast(message, 'error'))
      return
    }
    dispatch(showToast(`Account created. Setup email sent to ${v.recovery_email}.`))
    close()
    navigate(`/admin/users/${r.data.id}`)
  })
  return (
    <Dialog
      open={open}
      title="New user"
      onClose={close}
      actions={
        <>
          <Button variant="text" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" form="new-user" disabled={isSubmitting}>
            Create user
          </Button>
        </>
      }
    >
      <p className="mb-5">
        We'll email the recovery address that their Techomato Email account is ready, with a link to verify it and create a password.
      </p>
      <form id="new-user" noValidate onSubmit={submit} className="flex flex-col gap-4">
        <TextField label="Full name" autoComplete="off" autoFocus error={errors.full_name?.message} {...register('full_name')} />
        <TextField
          label="Techomato email"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          suffix={`@${DOMAIN}`}
          error={errors.username?.message}
          {...register('username')}
        />
        <TextField
          label="Recovery email"
          type="email"
          autoComplete="off"
          hint="Their personal email. The setup link is sent here."
          error={errors.recovery_email?.message}
          {...register('recovery_email')}
        />
      </form>
    </Dialog>
  )
}

function UserDetail({ id }: { id: string }) {
  const dispatch = useAppDispatch()
  const me = useAppSelector((s) => s.auth.user)
  const { data: u, isLoading, error, refetch } = useAdminUserQuery(id)
  const [update, { isLoading: saving }] = useAdminUpdateUserMutation()
  const [retry] = useAdminRetryProvisioningMutation()
  const [revoke] = useAdminRevokeSessionsMutation()
  const [resend, { isLoading: resending }] = useAdminResendSetupMutation()
  const [reason, setReason] = useState('')
  const [quota, setQuota] = useState<string | null>(null)
  const [limit, setLimit] = useState<string | null>(null)

  if (isLoading) return <Muted>Loading…</Muted>
  if (!u && error && (error as { status?: number }).status !== 404) return <LoadError what="this user" onRetry={refetch} />
  if (error || !u) return <Muted>User not found.</Muted>
  const self = me?.id === u.id
  const isSuper = me?.role === 'super_admin'

  const apply = async (changes: AdminUserUpdate, done: string) => {
    const r = await update({ id: u.id, ...changes, reason })
    if ('error' in r) dispatch(showToast((r.error as { message: string }).message, 'error'))
    else {
      dispatch(showToast(done))
      setReason('')
    }
  }
  const num = (v: string | null) => (v === null || v.trim() === '' ? null : Math.max(0, Math.floor(Number(v))))

  return (
    <div className="p-6">
      <Link to="/admin/users" className="mb-4 inline-flex items-center gap-2 text-sm text-primary hover:underline">
        <ArrowLeft className="size-4" aria-hidden /> All users
      </Link>
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={u.full_name} className="size-14 text-2xl" />
        <div className="min-w-0">
          <h1 className="text-lg font-semibold text-fg">{u.full_name}</h1>
          <p className="text-sm text-fg-muted">
            {u.email} · recovery {u.recovery_email || 'not set'}
          </p>
        </div>
        <div className="ml-auto flex gap-2">
          <Pill value={u.status} />
          <Pill value={u.mailbox_status} />
        </div>
      </div>

      {u.status === 'pending_verification' && (
        <div className="mt-6 flex flex-wrap items-center gap-4 rounded-xl border border-star/40 bg-star/10 p-4">
          <MailCheck className="size-5 shrink-0 text-fg-muted" aria-hidden />
          <p className="min-w-0 flex-1 text-sm text-fg">
            Waiting for {u.full_name} to set a password. The setup link was sent to <b className="font-semibold">{u.recovery_email}</b>
            {' '}and expires after 24 hours. The mailbox is created once they finish.
          </p>
          <Button
            variant="outlined"
            disabled={resending}
            onClick={async () => {
              const r = await resend(u.id)
              dispatch(showToast('error' in r ? (r.error as { message: string }).message : `New setup link sent to ${u.recovery_email}.`, 'error' in r ? 'error' : 'default'))
            }}
          >
            Resend setup email
          </Button>
        </div>
      )}

      <dl className="mt-6 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
        {[
          ['Role', u.role.replace('_', ' ')],
          ['Created', when(u.created_at)],
          ['Last sign-in', when(u.last_login_at)],
          ['Recipients sent (24 h)', `${u.sent_today} of ${u.daily_send_limit ?? 'default'}`],
          ['Sending', u.sending_disabled ? 'Disabled' : 'Allowed'],
          ['Mailbox error', u.mailbox_error ?? '—'],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-fg-muted">{k}</dt>
            <dd className="text-fg">{v}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-8 rounded-xl border border-divider bg-surface-3/50 p-5">
        <h2 className="text-base font-semibold text-fg">Actions</h2>
        <label className="mt-3 block text-sm text-fg-muted">
          Reason (recorded in the audit log)
          <input value={reason} maxLength={255} onChange={(e) => setReason(e.target.value)} className={`${fieldClass} mt-1 block w-full max-w-lg`} />
        </label>
        <div className="mt-4 flex flex-wrap gap-2">
          {u.status === 'active' && !self && (
            <Button variant="danger" disabled={saving} onClick={() => apply({ status: 'suspended' }, 'Account suspended and signed out everywhere.')}>
              Suspend account
            </Button>
          )}
          {u.status === 'suspended' && (
            <Button disabled={saving} onClick={() => apply({ status: 'active' }, 'Account reactivated.')}>
              Reactivate account
            </Button>
          )}
          <Button variant="outlined" disabled={saving} onClick={() => apply({ sending_disabled: !u.sending_disabled }, u.sending_disabled ? 'Sending allowed.' : 'Sending disabled.')}>
            {u.sending_disabled ? 'Allow sending' : 'Block sending'}
          </Button>
          {(u.mailbox_status === 'failed' || u.mailbox_status === 'not_provisioned') && u.status === 'active' && (
            <Button
              variant="outlined"
              onClick={async () => {
                const r = await retry(u.id)
                dispatch(showToast('error' in r ? (r.error as { message: string }).message : 'Mailbox setup restarted.', 'error' in r ? 'error' : 'default'))
              }}
            >
              Retry mailbox setup
            </Button>
          )}
          <Button
            variant="outlined"
            onClick={async () => {
              const r = await revoke(u.id)
              dispatch(showToast('error' in r ? (r.error as { message: string }).message : 'Signed out of all devices.', 'error' in r ? 'error' : 'default'))
            }}
          >
            Sign out everywhere
          </Button>
        </div>

        <div className="mt-6 flex flex-wrap items-end gap-4">
          <label className="text-sm text-fg-muted">
            Daily recipient limit
            <input
              type="number"
              min={0}
              placeholder="default"
              value={limit ?? u.daily_send_limit ?? ''}
              onChange={(e) => setLimit(e.target.value)}
              className={`${fieldClass} mt-1 block w-36`}
            />
          </label>
          <label className="text-sm text-fg-muted">
            Storage quota (MB)
            <input
              type="number"
              min={0}
              placeholder="none"
              value={quota ?? u.mailbox_quota_mb ?? ''}
              onChange={(e) => setQuota(e.target.value)}
              className={`${fieldClass} mt-1 block w-36`}
            />
          </label>
          {isSuper && !self && (
            <label className="text-sm text-fg-muted">
              Role
              <select
                value={u.role}
                onChange={(e) => apply({ role: e.target.value as AdminUserUpdate['role'] }, 'Role changed.')}
                className={`${fieldClass} mt-1 block`}
              >
                <option value="user">user</option>
                <option value="admin">admin</option>
                <option value="super_admin">super admin</option>
              </select>
            </label>
          )}
          <Button
            variant="tonal"
            disabled={saving || (limit === null && quota === null)}
            onClick={async () => {
              const changes: AdminUserUpdate = {}
              if (limit !== null) changes.daily_send_limit = num(limit)
              if (quota !== null) changes.mailbox_quota_mb = num(quota)
              await apply(changes, 'Limits saved.')
              setLimit(null)
              setQuota(null)
            }}
          >
            Save limits
          </Button>
        </div>
        <p className="mt-2 text-xs text-fg-muted">The storage quota is shown to the user; Dovecot doesn't enforce it until its quota plugin is configured.</p>
      </section>

      <section className="mt-6">
        <h2 className="mb-2 text-base font-semibold text-fg">Signed-in devices</h2>
        {u.sessions.length === 0 ? (
          <p className="text-sm text-fg-muted">None.</p>
        ) : (
          <ul className="divide-y divide-divider rounded-xl border border-divider">
            {u.sessions.map((s) => (
              <li key={s.id} className="px-4 py-3 text-sm">
                <p className="truncate text-fg">{s.user_agent ?? 'Unknown device'}</p>
                <p className="text-xs text-fg-muted">
                  {s.ip ?? 'unknown IP'} · last active {when(s.last_seen_at)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-6">
        <h2 className="mb-2 text-base font-semibold text-fg">Recent activity</h2>
        <AuditTable userId={u.id} />
      </section>
    </div>
  )
}

function AuditTable({ userId, action }: { userId?: string; action?: string }) {
  const [offset, setOffset] = useState(0)
  const { data, currentData, isFetching, error, refetch } = useAdminAuditQuery({ user_id: userId, action: action || undefined, limit: 50, offset })
  if (isFetching && !data?.items.length) return <Muted>Loading…</Muted>
  if (error && !currentData) return <LoadError what="the events" onRetry={refetch} />
  if (!data?.items.length) return <Muted>No events.</Muted>
  return (
    <div className="m-4 overflow-x-auto rounded-xl border border-divider">
      <table className="stack-table w-full">
        <thead>
          <tr className="border-b border-divider">
            <th className={th}>When</th>
            <th className={th}>Event</th>
            <th className={th}>By</th>
            <th className={th}>IP</th>
            <th className={th}>Details</th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((e) => (
            <tr key={e.id} className="border-b border-divider align-top">
              <td className={`${td} whitespace-nowrap text-fg-muted`}>{when(e.created_at)}</td>
              <td className={`${td} font-mono text-xs`}>{e.action}</td>
              <td className={td} data-label="By">{e.actor_email ?? '—'}</td>
              <td data-label="IP" className={`${td} text-fg-muted`}>{e.ip ?? '—'}</td>
              <td className={`${td} max-w-xs break-words font-mono text-xs text-fg-muted`} data-label={e.target_id || Object.keys(e.meta).length ? 'Details' : undefined}>
                {e.target_id && <span className="block">target {e.target_id}</span>}
                {Object.keys(e.meta).length > 0 && JSON.stringify(e.meta)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex items-center justify-end gap-1 px-4 py-2 text-xs text-fg-muted">
        <span className="tabular-nums">
          {offset + 1}–{offset + data.items.length} of {data.total}
        </span>
        <IconButton label="Newer events" disabled={!offset} onClick={() => setOffset((o) => Math.max(0, o - 50))}>
          <ChevronLeft className="size-5" />
        </IconButton>
        <IconButton label="Older events" disabled={offset + 50 >= data.total} onClick={() => setOffset((o) => o + 50)}>
          <ChevronRight className="size-5" />
        </IconButton>
      </div>
    </div>
  )
}

const MAX_RECIPIENTS = 100

/** The launch letter: paste addresses, check the real rendered email, send one message per person. */
function Announce() {
  const dispatch = useAppDispatch()
  const { data: preview, error: previewError, refetch: reloadPreview } = useAdminLaunchPreviewQuery()
  const [send, { isLoading }] = useAdminSendLaunchMutation()
  const [text, setText] = useState('')
  const [confirm, setConfirm] = useState(false)
  const { parsed, rest } = parseAddresses(text)
  const recipients = [...new Set(parsed.map((a) => a.email.toLowerCase()))]
  const tooMany = recipients.length > MAX_RECIPIENTS
  const ready = recipients.length > 0 && !rest && !tooMany

  const submit = async () => {
    setConfirm(false)
    const r = await send(recipients)
    if ('error' in r) return dispatch(showToast((r.error as { message: string }).message, 'error'))
    dispatch(showToast(`Launch email queued for ${r.data.sent} ${r.data.sent === 1 ? 'person' : 'people'}.`))
    setText('')
  }

  return (
    <div className="grid gap-6 p-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
      <section className="flex flex-col gap-3">
        <label htmlFor="launch-to" className="text-sm font-semibold text-fg">
          Recipients
        </label>
        <textarea
          id="launch-to"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={8}
          spellCheck={false}
          placeholder={'ana@example.org\nben@example.org, team@partner.com'}
          aria-describedby="launch-to-hint"
          className="w-full resize-y rounded-lg border border-outline bg-surface p-3 font-mono text-sm text-fg focus:border-2 focus:border-primary focus:outline-none"
        />
        <p id="launch-to-hint" role="status" className={`text-sm ${rest || tooMany ? 'text-error' : 'text-fg-muted'}`}>
          {rest
            ? `Not an email address: ${rest}`
            : tooMany
              ? `Up to ${MAX_RECIPIENTS} addresses per send (${recipients.length} entered).`
              : `${recipients.length} ${recipients.length === 1 ? 'address' : 'addresses'}. Separate with commas or new lines; duplicates are skipped.`}
        </p>
        <div className="rounded-xl border border-divider bg-surface-3 p-4 text-sm text-fg-muted">
          Each person gets their own copy, sent from the system address as an update, not a newsletter. Replies go to you.
        </div>
        <div>
          <Button disabled={!ready || isLoading} onClick={() => setConfirm(true)}>
            <Send className="size-4" aria-hidden /> Send launch email
          </Button>
        </div>
      </section>

      <section aria-label="Email preview" className="min-w-0 overflow-hidden rounded-xl border border-divider bg-surface">
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-b border-divider px-4 py-3 text-sm">
          <dt className="text-fg-muted">From</dt>
          <dd className="truncate text-fg">{preview?.from ?? '…'}</dd>
          <dt className="text-fg-muted">Reply-To</dt>
          <dd className="truncate text-fg">{preview?.reply_to ?? '…'}</dd>
          <dt className="text-fg-muted">Subject</dt>
          <dd className="truncate font-semibold text-fg">{preview?.subject ?? '…'}</dd>
        </dl>
        <div className="p-4">
          {preview ? <MessageFrame html={preview.html} showImages /> : previewError && <LoadError what="the preview" onRetry={reloadPreview} />}
        </div>
      </section>

      <Dialog
        open={confirm}
        title="Send launch email?"
        onClose={() => setConfirm(false)}
        actions={
          <>
            <Button variant="text" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <Button onClick={submit}>Send to {recipients.length}</Button>
          </>
        }
      >
        <p>
          "{preview?.subject}" goes to {recipients.length} {recipients.length === 1 ? 'person' : 'people'}, signed by you. This can't be undone.
        </p>
      </Dialog>
    </div>
  )
}

function Audit() {
  const [action, setAction] = useState('')
  return (
    <div>
      <div className="border-b border-divider px-4 py-3">
        <select aria-label="Filter events" value={action} onChange={(e) => setAction(e.target.value)} className={fieldClass}>
          <option value="">All events</option>
          <option value="login.">Sign-ins</option>
          <option value="admin.">Admin actions</option>
          <option value="mailbox.">Mailbox</option>
          <option value="password.">Passwords</option>
          <option value="account.">Accounts</option>
          <option value="session.">Sessions</option>
        </select>
      </div>
      <AuditTable key={action} action={action} />
    </div>
  )
}

function Abuse() {
  const [hours, setHours] = useState(24)
  const { data, isLoading, refetch } = useAdminAbuseQuery(hours, { pollingInterval: 60_000 })
  if (isLoading) return <Muted>Loading…</Muted>
  if (!data) return <LoadError what="the sending report" onRetry={refetch} />
  return (
    <div className="p-6">
      <div className="flex flex-wrap items-center gap-4">
        <select aria-label="Time window" value={hours} onChange={(e) => setHours(Number(e.target.value))} className={fieldClass}>
          <option value={1}>Last hour</option>
          <option value={24}>Last 24 hours</option>
          <option value={168}>Last 7 days</option>
        </select>
        <span className="text-sm text-fg-muted">
          Failed sign-ins (24 h): <b className="text-fg">{data.failed_logins_24h.toLocaleString()}</b>
        </span>
      </div>
      <h2 className="mb-2 mt-6 text-base font-semibold text-fg">Top senders</h2>
      {data.top_senders.length === 0 ? (
        <p className="text-sm text-fg-muted">No mail sent in this window.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-divider"><table className="stack-table w-full">
          <thead>
            <tr className="border-b border-divider">
              <th className={th}>Sender</th>
              <th className={`${th} text-right`}>Messages</th>
              <th className={`${th} text-right`}>Recipients</th>
              <th className={`${th} text-right`}>Failed</th>
            </tr>
          </thead>
          <tbody>
            {data.top_senders.map((s) => (
              <tr key={s.user_id} className="border-b border-divider">
                <td className={td}>
                  <Link to={`/admin/users/${s.user_id}`} className="text-primary hover:underline">
                    {s.email}
                  </Link>
                  {s.sending_disabled && <span className="ml-2"><Pill value="blocked" /></span>}
                </td>
                <td className={`${td} text-right tabular-nums`} data-label="Messages">{s.messages}</td>
                <td className={`${td} text-right tabular-nums`} data-label="Recipients">{s.recipients}</td>
                <td className={`${td} text-right tabular-nums ${s.failed ? 'text-error' : ''}`} data-label="Failed">{s.failed}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
      <h2 className="mb-2 mt-6 text-base font-semibold text-fg">Recent failures</h2>
      {data.recent_failures.length === 0 ? (
        <p className="text-sm text-fg-muted">None.</p>
      ) : (
        <ul className="divide-y divide-divider rounded-xl border border-divider">
          {data.recent_failures.map((f, i) => (
            <li key={i} className="px-4 py-3 text-sm">
              <span className="text-fg">{f.sender}</span> <span className="text-fg-muted">→ {f.recipients} recipient(s) · {when(f.at)}</span>
              <p className="text-xs text-error">{f.error}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
