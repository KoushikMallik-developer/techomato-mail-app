import { ArrowLeft, ChevronLeft, ChevronRight, Copy, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/store'
import { AccountMenu } from '@/components/layout/AccountMenu'
import { Avatar } from '@/components/ui/Avatar'
import { Button, IconButton } from '@/components/ui/Button'
import { Logo } from '@/components/ui/Logo'
import {
  type AdminUserUpdate,
  useAdminAbuseQuery,
  useAdminAuditQuery,
  useAdminCreateInviteMutation,
  useAdminInvitesQuery,
  useAdminRetryProvisioningMutation,
  useAdminRevokeInviteMutation,
  useAdminSetRegistrationMutation,
  useAdminRevokeSessionsMutation,
  useAdminStatsQuery,
  useAdminUpdateUserMutation,
  useAdminUserQuery,
  useAdminUsersQuery,
} from '@/features/admin/adminApi'
import { showToast } from '@/features/ui/toastSlice'
import { useApplyTheme } from '@/hooks/useApplyTheme'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'users', label: 'Users' },
  { id: 'invites', label: 'Invites' },
  { id: 'audit', label: 'Audit log' },
  { id: 'abuse', label: 'Sending & abuse' },
]

const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—')
const th = 'px-4 py-2.5 text-left text-xs font-medium text-fg-muted'
const td = 'px-4 py-2.5 text-sm text-fg'
const Muted = ({ children }: { children: React.ReactNode }) => <p className="px-6 py-8 text-sm text-fg-muted">{children}</p>

const STATUS_TONE: Record<string, string> = {
  active: 'bg-success/15 text-success',
  used: 'bg-primary-container text-fg',
  revoked: 'bg-error/15 text-error',
  ready: 'bg-success/15 text-success',
  suspended: 'bg-error/15 text-error',
  failed: 'bg-error/15 text-error',
  disabled: 'bg-error/15 text-error',
}
const Pill = ({ value }: { value: string }) => (
  <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_TONE[value] ?? 'bg-surface-2 text-fg-muted'}`}>{value.replace(/_/g, ' ')}</span>
)

/** Admin console: separate shell from the mail UI, like Google's Admin console. The API enforces every rule. */
export default function AdminPage() {
  const { tab = 'overview', id } = useParams()
  const theme = useAppSelector((s) => s.auth.user?.profile.theme ?? 'system')
  useApplyTheme(theme)
  if (!TABS.some((t) => t.id === tab)) return <Navigate to="/admin/overview" replace />
  return (
    <div className="flex h-full flex-col bg-bg">
      <header className="flex h-16 shrink-0 items-center gap-3 px-4">
        <Link to="/mail/inbox" aria-label="Back to TMail" className="flex items-center gap-2">
          <Logo />
        </Link>
        <span className="flex items-center gap-1.5 rounded-full bg-primary-container px-3 py-1 text-sm font-medium text-fg">
          <ShieldCheck className="size-4" aria-hidden /> Admin console
        </span>
        <div className="ml-auto">
          <AccountMenu />
        </div>
      </header>
      <nav aria-label="Admin sections" className="flex shrink-0 gap-1 overflow-x-auto px-4">
        {TABS.map((t) => (
          <NavLink
            key={t.id}
            to={`/admin/${t.id}`}
            className={({ isActive }) =>
              `whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium ${isActive ? 'bg-primary-container text-fg' : 'text-fg-muted hover:bg-hover'}`
            }
          >
            {t.label}
          </NavLink>
        ))}
      </nav>
      <main className="m-4 mt-3 min-h-0 flex-1 overflow-y-auto rounded-2xl bg-surface">
        {tab === 'overview' && <Overview />}
        {tab === 'users' && (id ? <UserDetail id={id} /> : <Users />)}
        {tab === 'invites' && <Invites />}
        {tab === 'audit' && <Audit />}
        {tab === 'abuse' && <Abuse />}
      </main>
    </div>
  )
}

function Stat({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-divider p-5">
      <p className="text-sm text-fg-muted">{label}</p>
      <p className="mt-1 text-3xl tabular-nums text-fg">{typeof value === 'number' ? value.toLocaleString() : value}</p>
      {hint && <p className="mt-1 text-xs text-fg-muted">{hint}</p>}
    </div>
  )
}

function Breakdown({ title, data }: { title: string; data: Record<string, number> }) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1])
  return (
    <section className="rounded-2xl border border-divider p-5">
      <h2 className="mb-3 text-sm font-medium text-fg">{title}</h2>
      {entries.length === 0 ? (
        <p className="text-sm text-fg-muted">None</p>
      ) : (
        <ul className="space-y-2">
          {entries.map(([k, v]) => (
            <li key={k} className="flex items-center justify-between text-sm">
              <Pill value={k} />
              <span className="tabular-nums text-fg">{v.toLocaleString()}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Overview() {
  const { data, isLoading, error } = useAdminStatsQuery(undefined, { pollingInterval: 60_000 })
  if (isLoading) return <Muted>Loading…</Muted>
  if (error || !data) return <Muted>Can't load statistics.</Muted>
  const users = Object.values(data.users_by_status).reduce((a, b) => a + b, 0)
  return (
    <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4">
      <Stat label="Accounts" value={users} hint={`${data.signups_7d} new this week`} />
      <Stat label="Signed-in sessions" value={data.active_sessions} />
      <Stat label="Messages sent (24 h)" value={data.sends_24h.accepted ?? 0} hint={`${data.recipients_24h.toLocaleString()} recipients`} />
      <Stat label="Failed sends (24 h)" value={data.sends_24h.failed ?? 0} />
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
  const { data, isFetching } = useAdminUsersQuery({ q: q || undefined, limit: PAGE, offset })
  return (
    <div>
      <div className="flex items-center gap-2 border-b border-divider px-4 py-3">
        <input
          type="search"
          aria-label="Search users"
          placeholder="Search by name or email"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setOffset(0)
          }}
          className="h-10 w-full max-w-sm rounded-full bg-surface-2 px-4 text-sm text-fg outline-none focus:ring-2 focus:ring-primary"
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
      <div className="overflow-x-auto">
        <table className={`w-full ${isFetching ? 'opacity-60' : ''}`}>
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
                <td className={td}>{u.role.replace('_', ' ')}</td>
                <td className={td}>
                  <Pill value={u.status} />
                </td>
                <td className={td}>
                  <Pill value={u.mailbox_status} />
                </td>
                <td className={`${td} whitespace-nowrap text-fg-muted`}>{when(u.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data && !data.items.length && <Muted>No users match.</Muted>}
    </div>
  )
}

function UserDetail({ id }: { id: string }) {
  const dispatch = useAppDispatch()
  const me = useAppSelector((s) => s.auth.user)
  const { data: u, isLoading, error } = useAdminUserQuery(id)
  const [update, { isLoading: saving }] = useAdminUpdateUserMutation()
  const [retry] = useAdminRetryProvisioningMutation()
  const [revoke] = useAdminRevokeSessionsMutation()
  const [reason, setReason] = useState('')
  const [quota, setQuota] = useState<string | null>(null)
  const [limit, setLimit] = useState<string | null>(null)

  if (isLoading) return <Muted>Loading…</Muted>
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
          <h1 className="text-[22px] text-fg">{u.full_name}</h1>
          <p className="text-sm text-fg-muted">
            {u.email} · recovery {u.recovery_email || 'not set'}
          </p>
        </div>
        <div className="ml-auto flex gap-2">
          <Pill value={u.status} />
          <Pill value={u.mailbox_status} />
        </div>
      </div>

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

      <section className="mt-8 rounded-2xl border border-divider p-5">
        <h2 className="text-base font-medium text-fg">Actions</h2>
        <label className="mt-3 block text-sm text-fg-muted">
          Reason (recorded in the audit log)
          <input value={reason} maxLength={255} onChange={(e) => setReason(e.target.value)} className="mt-1 block h-10 w-full max-w-lg rounded border border-outline bg-surface px-3 text-fg" />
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
              className="mt-1 block h-10 w-36 rounded border border-outline bg-surface px-3 text-fg"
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
              className="mt-1 block h-10 w-36 rounded border border-outline bg-surface px-3 text-fg"
            />
          </label>
          {isSuper && !self && (
            <label className="text-sm text-fg-muted">
              Role
              <select
                value={u.role}
                onChange={(e) => apply({ role: e.target.value as AdminUserUpdate['role'] }, 'Role changed.')}
                className="mt-1 block h-10 rounded border border-outline bg-surface px-3 text-fg"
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
        <h2 className="mb-2 text-base font-medium text-fg">Signed-in devices</h2>
        {u.sessions.length === 0 ? (
          <p className="text-sm text-fg-muted">None.</p>
        ) : (
          <ul className="divide-y divide-divider rounded-2xl border border-divider">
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
        <h2 className="mb-2 text-base font-medium text-fg">Recent activity</h2>
        <AuditTable userId={u.id} />
      </section>
    </div>
  )
}

function AuditTable({ userId, action }: { userId?: string; action?: string }) {
  const [offset, setOffset] = useState(0)
  const { data, isLoading } = useAdminAuditQuery({ user_id: userId, action: action || undefined, limit: 50, offset })
  if (isLoading) return <Muted>Loading…</Muted>
  if (!data?.items.length) return <Muted>No events.</Muted>
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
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
              <td className={td}>{e.actor_email ?? '—'}</td>
              <td className={`${td} text-fg-muted`}>{e.ip ?? '—'}</td>
              <td className={`${td} max-w-xs break-words font-mono text-xs text-fg-muted`}>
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

function Audit() {
  const [action, setAction] = useState('')
  return (
    <div>
      <div className="border-b border-divider px-4 py-3">
        <select aria-label="Filter events" value={action} onChange={(e) => setAction(e.target.value)} className="h-10 rounded-full bg-surface-2 px-4 text-sm text-fg">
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
  const { data, isLoading } = useAdminAbuseQuery(hours, { pollingInterval: 60_000 })
  if (isLoading || !data) return <Muted>Loading…</Muted>
  return (
    <div className="p-6">
      <div className="flex flex-wrap items-center gap-4">
        <select aria-label="Time window" value={hours} onChange={(e) => setHours(Number(e.target.value))} className="h-10 rounded-full bg-surface-2 px-4 text-sm text-fg">
          <option value={1}>Last hour</option>
          <option value={24}>Last 24 hours</option>
          <option value={168}>Last 7 days</option>
        </select>
        <span className="text-sm text-fg-muted">
          Failed sign-ins (24 h): <b className="text-fg">{data.failed_logins_24h.toLocaleString()}</b>
        </span>
      </div>
      <h2 className="mb-2 mt-6 text-base font-medium text-fg">Top senders</h2>
      {data.top_senders.length === 0 ? (
        <p className="text-sm text-fg-muted">No mail sent in this window.</p>
      ) : (
        <table className="w-full rounded-2xl border border-divider">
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
                <td className={`${td} text-right tabular-nums`}>{s.messages}</td>
                <td className={`${td} text-right tabular-nums`}>{s.recipients}</td>
                <td className={`${td} text-right tabular-nums ${s.failed ? 'text-error' : ''}`}>{s.failed}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <h2 className="mb-2 mt-6 text-base font-medium text-fg">Recent failures</h2>
      {data.recent_failures.length === 0 ? (
        <p className="text-sm text-fg-muted">None.</p>
      ) : (
        <ul className="divide-y divide-divider rounded-2xl border border-divider">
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

const MODE_TEXT = {
  open: 'Sign-up is open: anyone can create an account. Invites still work.',
  invite: 'Sign-up is invite-only: people need one of these links to create an account.',
  closed: 'Sign-up is closed: nobody can create an account, even with an invite.',
}

function Invites() {
  const dispatch = useAppDispatch()
  const { data, isLoading } = useAdminInvitesQuery()
  const [create, { isLoading: creating }] = useAdminCreateInviteMutation()
  const [revoke] = useAdminRevokeInviteMutation()
  const [setRegistration, { isLoading: switching }] = useAdminSetRegistrationMutation()
  const isSuper = useAppSelector((s) => s.auth.user?.role === 'super_admin')
  const [note, setNote] = useState('')
  const [days, setDays] = useState(7)
  const [link, setLink] = useState<string | null>(null)

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      dispatch(showToast('Invite link copied.'))
    } catch {
      dispatch(showToast("Couldn't copy. Select the link and copy it yourself.", 'error'))
    }
  }

  if (isLoading || !data) return <Muted>Loading…</Muted>
  return (
    <div className="p-6">
      <label className="flex items-center gap-3 text-sm font-medium text-fg">
        <input
          type="checkbox"
          role="switch"
          className="size-5 accent-primary"
          checked={data.mode !== 'open'}
          disabled={!isSuper || switching}
          onChange={async (e) => {
            const mode = e.target.checked ? 'invite' : 'open'
            if (mode === 'open' && !window.confirm('Open sign-up to anyone? There is no CAPTCHA, so sign-ups are capped per hour.')) return
            const r = await setRegistration(mode)
            if ('error' in r) dispatch(showToast((r.error as { message: string }).message, 'error'))
          }}
        />
        Invite-only sign-up
      </label>
      <p className="mt-2 text-sm text-fg-muted">
        {MODE_TEXT[data.mode]}
        {!isSuper && ' Only a super admin can change this.'}
      </p>

      <form
        className="mt-6 flex flex-wrap items-end gap-3 rounded-2xl border border-divider p-5"
        onSubmit={async (e) => {
          e.preventDefault()
          const r = await create({ note: note.trim(), expires_days: days })
          if ('error' in r) return void dispatch(showToast((r.error as { message: string }).message, 'error'))
          setLink(r.data.link)
          setNote('')
        }}
      >
        <label className="text-sm text-fg-muted">
          Who is it for? (only admins see this)
          <input value={note} maxLength={120} onChange={(e) => setNote(e.target.value)} className="mt-1 block h-10 w-72 max-w-full rounded border border-outline bg-surface px-3 text-fg" />
        </label>
        <label className="text-sm text-fg-muted">
          Expires after
          <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="mt-1 block h-10 rounded border border-outline bg-surface px-3 text-fg">
            {[1, 3, 7, 14, 30].map((d) => (
              <option key={d} value={d}>
                {d} day{d > 1 ? 's' : ''}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" disabled={creating}>
          Create invite link
        </Button>
      </form>

      {link && (
        <div role="status" className="mt-4 rounded-2xl bg-primary-container p-4 text-sm text-fg">
          <p className="font-medium">Send this link to the person you're inviting. It works once, and it won't be shown again.</p>
          <div className="mt-2 flex items-center gap-2">
            <input readOnly value={link} aria-label="Invite link" onFocus={(e) => e.target.select()} className="h-10 min-w-0 flex-1 rounded border border-outline bg-surface px-3 font-mono text-xs text-fg" />
            <IconButton label="Copy invite link" onClick={() => copy(link)}>
              <Copy className="size-5" />
            </IconButton>
          </div>
        </div>
      )}

      <h2 className="mb-2 mt-8 text-base font-medium text-fg">Invites</h2>
      {data.items.length === 0 ? (
        <p className="text-sm text-fg-muted">No invites yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-divider">
          <table className="w-full">
            <thead>
              <tr className="border-b border-divider">
                <th className={th}>For</th>
                <th className={th}>Status</th>
                <th className={th}>Created</th>
                <th className={th}>Expires</th>
                <th className={th}>Used by</th>
                <th className={th}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((i) => (
                <tr key={i.id} className="border-b border-divider">
                  <td className={td}>{i.note || '—'}</td>
                  <td className={td}>
                    <Pill value={i.state} />
                  </td>
                  <td className={`${td} whitespace-nowrap text-fg-muted`}>
                    {when(i.created_at)}
                    {i.created_by_email && <span className="block text-xs">by {i.created_by_email}</span>}
                  </td>
                  <td className={`${td} whitespace-nowrap text-fg-muted`}>{when(i.expires_at)}</td>
                  <td className={td}>{i.used_by_email ?? '—'}</td>
                  <td className={`${td} text-right`}>
                    {i.state === 'active' && (
                      <Button
                        variant="text"
                        onClick={async () => {
                          const r = await revoke(i.id)
                          dispatch(showToast('error' in r ? (r.error as { message: string }).message : 'Invite revoked.', 'error' in r ? 'error' : 'default'))
                        }}
                      >
                        Revoke
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
