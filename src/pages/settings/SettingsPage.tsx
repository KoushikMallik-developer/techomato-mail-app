import { NavLink, Navigate, useParams } from 'react-router-dom'
import { AccountTab } from './AccountTab'
import { ContactsTab } from './ContactsTab'
import { GeneralTab } from './GeneralTab'
import { LabelsTab } from './LabelsTab'
import { SecurityTab } from './SecurityTab'

const TABS = [
  { id: 'general', label: 'General', Component: GeneralTab },
  { id: 'labels', label: 'Labels', Component: LabelsTab },
  { id: 'contacts', label: 'Contacts', Component: ContactsTab },
  { id: 'account', label: 'Account', Component: AccountTab },
  { id: 'security', label: 'Security', Component: SecurityTab },
]

export default function SettingsPage() {
  const { tab } = useParams()
  const current = TABS.find((t) => t.id === tab)
  if (!current) return <Navigate to="/settings/general" replace />
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <h1 className="px-6 pt-5 text-[22px] text-fg">Settings</h1>
      <nav aria-label="Settings sections" className="flex shrink-0 gap-1 overflow-x-auto border-b border-divider px-4">
        {TABS.map((t) => (
          <NavLink
            key={t.id}
            to={`/settings/${t.id}`}
            className={({ isActive }) =>
              `relative whitespace-nowrap px-4 py-3 text-sm font-medium ${isActive ? 'text-primary after:absolute after:inset-x-2 after:bottom-0 after:h-[3px] after:rounded-t-full after:bg-primary' : 'text-fg-muted hover:bg-hover'}`
            }
          >
            {t.label}
          </NavLink>
        ))}
      </nav>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <current.Component />
      </div>
    </div>
  )
}

/** Label-left / control-right row used by every settings tab (Gmail settings layout). */
export function SettingRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2 border-b border-divider px-6 py-5 md:grid-cols-[220px_1fr] md:gap-6">
      <div className="text-sm font-medium text-fg">{label}</div>
      <div className="min-w-0 text-sm text-fg">{children}</div>
    </div>
  )
}
