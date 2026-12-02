import { useEffect, useRef, type ReactNode } from 'react'
import type { Page } from '../../pages/types.ts'
import { useUiStore } from '../store/uiStore.ts'

const PAGES: ReadonlyArray<{ name: Page; icon: string }> = [
  { name: 'Home', icon: '⌂' },
  { name: 'Library', icon: '▤' },
  { name: 'Calendar', icon: '▦' },
  { name: 'Dashboard', icon: '◫' },
  { name: 'Settings', icon: '⚙' },
]

export interface AppShellProps {
  noteCount?: number
  userSlot?: ReactNode
  children: ReactNode
}

export default function AppShell({ noteCount = 12, userSlot, children }: AppShellProps) {
  const activePage = useUiStore((state) => state.activePage)
  const navigate = useUiStore((state) => state.navigate)
  const searchQuery = useUiStore((state) => state.searchQuery)
  const setSearchQuery = useUiStore((state) => state.setSearchQuery)
  const toggleCmdK = useUiStore((state) => state.toggleCmdK)
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        toggleCmdK()
        searchInputRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [toggleCmdK])

  return (
    <div className="laptop-shell">
      <div className="app-frame laptop-frame">
        <aside className="sidebar">
          <div className="brand">
            <span className="brand-mark">k</span>
            <span>khataa</span>
          </div>
          <button type="button" className="profile-switch">
            <span className="avatar">A</span>
            <span>
              <b>Alex’s space</b>
              <small>Personal workspace</small>
            </span>
            <i>⌄</i>
          </button>
          <div className="nav-caption">WORKSPACE</div>
          <nav aria-label="Primary workspace navigation">
            {PAGES.map(({ name, icon }) => (
              <button
                key={name}
                type="button"
                className={`nav-item ${activePage === name ? 'active' : ''}`}
                aria-current={activePage === name ? 'page' : undefined}
                onClick={() => navigate(name)}
              >
                <span className="nav-icon">{icon}</span>
                {name}
                {name === 'Library' && <small className="nav-count">{noteCount}</small>}
              </button>
            ))}
          </nav>
          <div className="sidebar-bottom">
            <div className="sidebar-tip">
              <span>✳</span>
              <b>Make space for ideas.</b>
              <p>They have a way of finding their shape.</p>
            </div>
            <button type="button" className="help-link">
              ? &nbsp; Help & feedback
            </button>
            {userSlot ?? (
              <div className="account-row">
                <span className="avatar avatar-photo">A</span>
                <span>
                  <b>Alex Morgan</b>
                  <small>Free plan</small>
                </span>
                <button type="button" aria-label="Account menu">
                  ···
                </button>
              </div>
            )}
          </div>
        </aside>
        <div className="main-column">
          <header className="topbar">
            <div className="breadcrumbs" aria-label="Breadcrumb">
              Your space <span>/</span> {activePage}
            </div>
            <div className="topbar-actions">
              <label className="search-box">
                <span>⌕</span>
                <input
                  ref={searchInputRef}
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search anything..."
                />
                <kbd>⌘ K</kbd>
              </label>
              <button type="button" className="icon-button" aria-label="Notifications">
                ♧<i />
              </button>
            </div>
          </header>
          {children}
          <footer className="footer-note">
            Made for the thoughts that find you. <span>✳</span>
          </footer>
        </div>
      </div>
    </div>
  )
}
