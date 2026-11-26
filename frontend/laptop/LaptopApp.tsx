import { useEffect, type ReactNode } from 'react'
import type { NavProps, Page } from '../../src/pages/HomePage'

const pages: { name: Page; icon: string }[] = [
  { name: 'Home', icon: '⌂' }, { name: 'Library', icon: '▤' }, { name: 'Calendar', icon: '▦' }, { name: 'Dashboard', icon: '◫' }, { name: 'Settings', icon: '⚙' },
]

type Props = NavProps & { query: string; onQueryChange: (query: string) => void; children: ReactNode }
export default function LaptopApp({ activePage, onNavigate, query, onQueryChange, children }: Props) {
  useEffect(() => {
    const handleNavigate = (event: Event) => onNavigate((event as CustomEvent<Page>).detail)
    window.addEventListener('navigate', handleNavigate)
    return () => window.removeEventListener('navigate', handleNavigate)
  }, [onNavigate])
  return <div className="app-frame laptop-frame"><aside className="sidebar"><div className="brand"><span className="brand-mark">k</span><span>khataa</span></div><button className="profile-switch"><span className="avatar">A</span><span><b>Alex’s space</b><small>Personal workspace</small></span><i>⌄</i></button><div className="nav-caption">WORKSPACE</div><nav>{pages.map(({ name, icon }) => <button key={name} className={`nav-item ${activePage === name ? 'active' : ''}`} onClick={() => onNavigate(name)}><span className="nav-icon">{icon}</span>{name}{name === 'Library' && <small className="nav-count">12</small>}</button>)}</nav><div className="sidebar-bottom"><div className="sidebar-tip"><span>✳</span><b>Make space for ideas.</b><p>They have a way of finding their shape.</p></div><button className="help-link">? &nbsp; Help & feedback</button><div className="account-row"><span className="avatar avatar-photo">A</span><span><b>Alex Morgan</b><small>Free plan</small></span><button aria-label="Account menu">···</button></div></div></aside><div className="main-column"><header className="topbar"><div className="breadcrumbs">Your space <span>/</span> {activePage}</div><div className="topbar-actions"><label className="search-box"><span>⌕</span><input value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder="Search anything..."/><kbd>⌘ K</kbd></label><button className="icon-button" aria-label="Notifications">♧<i /></button></div></header>{children}<footer className="footer-note">Made for the thoughts that find you. <span>✳</span></footer></div></div>
}
