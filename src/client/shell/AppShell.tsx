import { startTransition, useEffect, type ReactNode } from 'react'
import { Icon } from '../../components/khataa/Icon.tsx'
import { SecondaryButton } from '../../components/khataa/Button.tsx'
import type { Page } from '../../pages/types.ts'
import { useUiStore } from '../store/uiStore.ts'

const NAV_MODES: ReadonlyArray<{ name: Page; icon: string }> = [
  { name: 'Home', icon: 'home' },
  { name: 'Notes', icon: 'description' },
  { name: 'Mindmaps', icon: 'account_tree' },
  { name: 'Journal', icon: 'lock' },
  { name: 'Vault', icon: 'shield' },
]

export interface AppShellProps {
  children: ReactNode
  onLockVault?: () => void
  onOpenSearch?: () => void
}

export default function AppShell({ children, onLockVault, onOpenSearch }: AppShellProps) {
  const activePage = useUiStore((state) => state.activePage)
  const navigate = useUiStore((state) => state.navigate)
  const toggleCmdK = useUiStore((state) => state.toggleCmdK)
  const lockVault = useUiStore((state) => state.lockVault)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (onOpenSearch) onOpenSearch()
        else toggleCmdK()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onOpenSearch, toggleCmdK])

  const handleNavigate = (page: Page) => {
    startTransition(() => {
      navigate(page)
    })
  }

  const handleLock = () => {
    if (onLockVault) onLockVault()
    else lockVault()
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface text-on-surface">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header
        className="sticky top-0 z-40 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-outline-variant bg-surface-container-lowest px-4 sm:px-6"
        style={{ viewTransitionName: 'persistent-header' }}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] bg-primary font-display text-title-md text-on-primary"
          >
            K
          </span>
          <span translate="no" className="font-display text-headline-md tracking-tight text-on-surface">
            Khataa
          </span>
        </div>

        <nav
          aria-label="Workspace modes"
          className="flex min-w-0 items-center gap-1 overflow-x-auto rounded border border-outline-variant bg-surface-container p-1"
        >
          {NAV_MODES.map(({ name, icon }) => {
            const active = activePage === name
            return (
              <button
                key={name}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => handleNavigate(name)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-sm px-3 py-1 text-label-lg transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  active
                    ? 'border border-outline-variant bg-surface-container-lowest text-primary'
                    : 'border border-transparent text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <Icon name={icon} size={18} />
                <span>{name}</span>
              </button>
            )
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => (onOpenSearch ? onOpenSearch() : toggleCmdK())}
            aria-label="Search notes"
            className="inline-flex items-center gap-2 rounded-[6px] border border-outline-variant bg-surface-container-low px-2.5 py-1.5 text-label-sm text-on-surface-variant transition-colors duration-state-change ease-state-change hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Icon name="search" size={16} />
            <span>Search…</span>
            <kbd className="rounded-sm border border-outline-variant bg-surface-container-lowest px-1.5 py-0.5 font-mono text-[10px] text-on-surface-variant">
              ⌘&nbsp;K
            </kbd>
          </button>

          <span
            role="status"
            className="inline-flex items-center gap-1.5 rounded-full bg-surface-container px-2.5 py-1 text-label-sm text-on-surface-variant"
          >
            <Icon name="verified_user" size={16} className="text-primary" />
            <span>Vault unlocked</span>
          </span>

          <SecondaryButton
            onClick={handleLock}
            className="px-3 py-1.5 text-label-sm"
          >
            <Icon name="lock" size={16} className="text-secondary" />
            <span>Lock vault</span>
          </SecondaryButton>
        </div>
      </header>

      <div id="main-content" className="flex min-h-0 flex-1 flex-col">
        {children}
      </div>
    </div>
  )
}
