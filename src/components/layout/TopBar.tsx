import { CircleHelp, Menu, Search, Settings } from 'lucide-react'
import { Link } from 'react-router-dom'
import { IconButton } from '@/components/ui/Button'
import { Logo } from '@/components/ui/Logo'
import { AccountMenu } from './AccountMenu'

interface Props {
  menuExpanded: boolean
  onMenu: () => void
  onQuickSettings: () => void
  onSearch: (q: string) => void
}

export function TopBar({ menuExpanded, onMenu, onQuickSettings, onSearch }: Props) {
  return (
    <header className="flex h-16 shrink-0 items-center gap-2 px-2 sm:px-4">
      <div className="flex shrink-0 items-center gap-1 md:w-[232px]">
        <IconButton label="Main menu" aria-expanded={menuExpanded} onClick={onMenu} className="size-12">
          <Menu className="size-6" />
        </IconButton>
        <Link to="/mail/inbox" aria-label="TMail inbox" className="hidden px-1 sm:block">
          <Logo />
        </Link>
      </div>

      <form
        role="search"
        className="flex h-12 min-w-0 max-w-[720px] flex-1 items-center rounded-full bg-surface-2 px-1 focus-within:bg-surface focus-within:shadow-md"
        onSubmit={(e) => {
          e.preventDefault()
          onSearch(String(new FormData(e.currentTarget).get('q') ?? ''))
        }}
      >
        <IconButton label="Search" type="submit">
          <Search className="size-5" />
        </IconButton>
        <input type="search" name="q" aria-label="Search mail" placeholder="Search mail" className="h-full min-w-0 flex-1 bg-transparent px-2 pr-4 text-base text-fg outline-none placeholder:text-fg-muted" />
      </form>

      <div className="ml-auto flex shrink-0 items-center">
        <a href="https://techomato.com" target="_blank" rel="noreferrer" aria-label="Support" className="hidden size-10 items-center justify-center rounded-full text-fg-muted hover:bg-hover md:inline-flex">
          <CircleHelp className="size-5" />
        </a>
        <IconButton label="Settings" onClick={onQuickSettings} className="hidden sm:inline-flex">
          <Settings className="size-5" />
        </IconButton>
        <AccountMenu />
      </div>
    </header>
  )
}
