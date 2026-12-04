import { Contact, type LucideIcon, Shield, SlidersHorizontal, Tag, UserRound } from 'lucide-react'
import { NavLink, Navigate, useParams } from 'react-router-dom'
import { AccountTab } from './AccountTab'
import { ContactsTab } from './ContactsTab'
import { GeneralTab } from './GeneralTab'
import { LabelsTab } from './LabelsTab'
import { SecurityTab } from './SecurityTab'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

const TABS: { id: string; label: string; hint: string; icon: LucideIcon; Component: () => JSX.Element }[] = [
  { id: 'general', label: 'General', hint: 'Theme, density, time zone, signature', icon: SlidersHorizontal, Component: GeneralTab },
  { id: 'labels', label: 'Labels', hint: 'Create, rename and remove labels', icon: Tag, Component: LabelsTab },
  { id: 'contacts', label: 'Contacts', hint: 'People you email', icon: Contact, Component: ContactsTab },
  { id: 'account', label: 'Account', hint: 'Name, recovery email, delete account', icon: UserRound, Component: AccountTab },
  { id: 'security', label: 'Security', hint: 'Password, devices, sign-in activity', icon: Shield, Component: SecurityTab },
]

/** Settings, Outlook-style: section list on the left, the section's cards on the right. */
export default function SettingsPage() {
  const { tab } = useParams()
  const current = TABS.find((t) => t.id === tab)
  useDocumentTitle(current && `${current.label} settings`)
  if (!current) return <Navigate to="/settings/general" replace />
  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <aside className="shrink-0 border-divider lg:w-64 lg:border-r lg:bg-surface-3/60">
        <h1 className="px-5 pb-2 pt-4 text-lg font-semibold text-fg">Settings</h1>
        <nav aria-label="Settings sections" className="flex gap-1 overflow-x-auto px-3 pb-2 lg:flex-col lg:overflow-visible">
          {TABS.map(({ id, label, hint, icon: Icon }) => (
            <NavLink
              key={id}
              to={`/settings/${id}`}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors pointer-coarse:py-3 lg:py-2.5 ${
                  isActive ? 'bg-primary-container font-semibold text-fg' : 'text-fg hover:bg-hover'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={`size-[18px] shrink-0 ${isActive ? 'text-primary' : 'text-fg-muted'}`} aria-hidden />
                  <span className="min-w-0">
                    <span className="block">{label}</span>
                    <span className="hidden truncate text-xs font-normal text-fg-muted lg:block">{hint}</span>
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="relative min-h-0 flex-1 overflow-y-auto bg-surface-3/40">
        <div className="mx-auto max-w-3xl px-4 pb-24 pt-5 sm:px-6">
          <h2 className="text-xl font-semibold text-fg">{current.label}</h2>
          <p className="mb-5 mt-1 text-sm text-fg-muted">{current.hint}</p>
          <div className="@container flex flex-col gap-3">
            <current.Component />
          </div>
        </div>
      </div>
    </div>
  )
}

/** One setting as a card: title on the left (top on phones), control on the right. */
export function SettingRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-3 rounded-xl border border-divider bg-surface p-5 @xl:grid-cols-[180px_1fr] @xl:gap-6">
      <h3 className="text-sm font-semibold text-fg">{label}</h3>
      <div className="min-w-0 text-sm text-fg">{children}</div>
    </section>
  )
}
