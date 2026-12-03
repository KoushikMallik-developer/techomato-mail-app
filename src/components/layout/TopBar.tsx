import { CircleHelp, Menu, Settings } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Logo } from '@/components/ui/Logo'
import { AccountMenu } from './AccountMenu'
import { SearchBox } from './SearchBox'

interface Props {
  menuExpanded: boolean
  onMenu: () => void
  onQuickSettings: () => void
  onSearch: (q: string) => void
}

const shellButton =
  'inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-on-shell-muted transition-colors hover:bg-shell-field-hover hover:text-on-shell'

/** Ink app bar: menu and brand, a wide search field, then help, settings and the account. */
export function TopBar({ menuExpanded, onMenu, onQuickSettings, onSearch }: Props) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 bg-shell px-2 text-on-shell sm:px-3 dark:border-b dark:border-divider">
      <div className="flex shrink-0 items-center gap-1 md:w-[244px]">
        <button type="button" aria-label="Main menu" title="Main menu" aria-expanded={menuExpanded} onClick={onMenu} className={shellButton}>
          <Menu className="size-5" />
        </button>
        <Link to="/mail/inbox" aria-label="Techomato Email inbox" className="hidden rounded-lg px-1.5 py-1 sm:block">
          <Logo tone="shell" />
        </Link>
      </div>

      <SearchBox onSearch={onSearch} />

      <div className="ml-auto flex shrink-0 items-center gap-0.5">
        <a href="https://techomato.com" target="_blank" rel="noreferrer" aria-label="Support" title="Support" className={`${shellButton} max-md:hidden`}>
          <CircleHelp className="size-5" />
        </a>
        <button type="button" aria-label="Settings" title="Settings" onClick={onQuickSettings} className={`${shellButton} max-sm:hidden`}>
          <Settings className="size-5" />
        </button>
        <AccountMenu />
      </div>
    </header>
  )
}
