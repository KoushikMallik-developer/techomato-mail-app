import { Contact, type LucideIcon, Mail, Settings, ShieldCheck } from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'
import { useAppSelector } from '@/app/store'

interface App {
  to: string
  label: string
  icon: LucideIcon
  match: (path: string) => boolean
}

const APPS: App[] = [
  { to: '/mail/inbox', label: 'Mail', icon: Mail, match: (p) => p.startsWith('/mail') },
  { to: '/settings/contacts', label: 'Contacts', icon: Contact, match: (p) => p === '/settings/contacts' },
  { to: '/settings/general', label: 'Settings', icon: Settings, match: (p) => p.startsWith('/settings') && p !== '/settings/contacts' },
]
const ADMIN: App = { to: '/admin/overview', label: 'Admin', icon: ShieldCheck, match: (p) => p.startsWith('/admin') }

/** Outlook-style app switcher on the far left (desktop only). */
export function AppRail() {
  const { pathname } = useLocation()
  const role = useAppSelector((s) => s.auth.user?.role)
  const apps = role === 'admin' || role === 'super_admin' ? [...APPS, ADMIN] : APPS
  return (
    <nav aria-label="Apps" className="flex w-16 shrink-0 flex-col items-center gap-1 pt-3">
      {apps.map(({ to, label, icon: Icon, match }) => {
        const active = match(pathname)
        return (
          <NavLink
            key={to}
            to={to}
            aria-current={active ? 'page' : undefined}
            className="group flex w-14 flex-col items-center gap-1 rounded-lg py-1.5 text-[11px] font-medium text-fg-muted hover:text-fg"
          >
            <span
              className={`flex h-8 w-11 items-center justify-center rounded-lg transition-colors ${
                active ? 'bg-primary-container text-primary' : 'group-hover:bg-hover'
              }`}
            >
              <Icon className="size-5" strokeWidth={active ? 2.3 : 1.9} aria-hidden />
            </span>
            <span className={active ? 'font-semibold text-fg' : ''}>{label}</span>
          </NavLink>
        )
      })}
    </nav>
  )
}
