import type { ReactNode } from 'react'
import type { NavProps, Page } from '../../src/pages/HomePage'

const pages: { name: Page; icon: string }[] = [
  { name: 'Home', icon: '⌂' }, { name: 'Library', icon: '▤' }, { name: 'Calendar', icon: '▦' }, { name: 'Dashboard', icon: '◫' }, { name: 'Settings', icon: '⚙' },
]

export default function MobileApp({ activePage, onNavigate, children }: NavProps & { children: ReactNode }) {
  return <div className="app-frame mobile-frame"><header className="mobile-topbar"><div className="brand"><span className="brand-mark">k</span><span>khataa</span></div><button className="icon-button" aria-label="Search">⌕</button></header>{children}<nav className="mobile-nav">{pages.map(({ name, icon }) => <button key={name} className={activePage === name ? 'active' : ''} onClick={() => onNavigate(name)}><span>{icon}</span><small>{name}</small></button>)}</nav></div>
}
