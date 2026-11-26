import { useMemo, useState } from 'react'
import LaptopApp from '../../frontend/laptop/LaptopApp'
import MobileApp from '../../frontend/mobile/MobileApp'

export type Page = 'Home' | 'Library' | 'Calendar' | 'Dashboard' | 'Settings'
export type NavProps = { activePage: Page; onNavigate: (page: Page) => void }

const notes = [
  { title: 'A quieter kind of productivity', category: 'PERSONAL', date: 'Today, 9:42 AM', color: 'lavender', excerpt: 'Make room for the work that matters. A few thoughts on slowing down, finding focus, and building a rhythm that lasts.' },
  { title: 'Ideas for the next chapter', category: 'WORKSPACE', date: 'Yesterday', color: 'peach', excerpt: 'A collection of directions to explore, questions to ask, and little sparks worth following.' },
  { title: 'Reading list · autumn', category: 'READING', date: 'Oct 21', color: 'mint', excerpt: 'Books and essays to spend a slow Sunday with. Start with the ones that make you curious.' },
]

function Content({ activePage, query, onCreate }: { activePage: Page; query: string; onCreate: () => void }) {
  const filteredNotes = useMemo(() => notes.filter((note) => note.title.toLowerCase().includes(query.toLowerCase())), [query])
  const [selectedDay, setSelectedDay] = useState(24)
  return <main className="workspace-main">
    <header className="page-header"><div><div className="eyebrow">THURSDAY, OCTOBER 24, 2024</div><h1>{activePage === 'Home' ? 'Good morning, Alex' : activePage}</h1><p>{activePage === 'Home' ? 'A little space for all the things on your mind.' : `Your ${activePage.toLowerCase()} space, just the way you left it.`}</p></div><button className="primary-button" onClick={onCreate}><span>＋</span> New note</button></header>
    {activePage === 'Home' && <>
      <section className="welcome-card"><div className="welcome-copy"><span className="welcome-label">A THOUGHT FOR TODAY</span><h2>“Almost everything will work again if you unplug it for a few minutes, including you.”</h2><span className="welcome-author">— Anne Lamott</span></div><div className="sun-art" aria-hidden="true"><i /><b /><span>✳</span></div></section>
      <section className="section-heading"><div><h2>Pick up where you left off</h2><p>Your recent notes and ideas</p></div><button className="text-button" onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'Library' }))}>See all <span>↗</span></button></section>
      <section className="note-grid">{filteredNotes.map((note) => <article className={`note-card ${note.color}`} key={note.title}><div className="note-meta"><span>{note.category}</span><button aria-label="More options">···</button></div><h3>{note.title}</h3><p>{note.excerpt}</p><div className="note-footer"><span className="note-date">◷ &nbsp;{note.date}</span><span className="note-link">↗</span></div></article>)}{filteredNotes.length === 0 && <p className="empty-state">No notes match “{query}”. Try another search.</p>}</section>
      <section className="section-heading mindmap-heading"><div><h2>Your thoughts, connected</h2><p>A mind map in progress</p></div><button className="text-button">Open map <span>↗</span></button></section>
      <section className="map-preview"><div className="map-lines"><span className="branch branch-one" /><span className="branch branch-two" /><span className="branch branch-three" /><span className="branch branch-four" /><b className="map-node node-center">Next chapter</b><b className="map-node node-a">What matters?</b><b className="map-node node-b">Small experiments</b><b className="map-node node-c">Make space</b><b className="map-node node-d">Keep learning</b></div><span className="map-caption">A few ideas, taking shape.</span></section>
    </>}
    {activePage === 'Library' && <><section className="library-toolbar"><div className="filter-pills"><button className="pill selected">All notes <span>12</span></button><button className="pill">Notes <span>8</span></button><button className="pill">Mind maps <span>4</span></button></div><button className="sort-button">↕ &nbsp; Recently edited</button></section><section className="folder-grid"><article className="folder-card"><span className="folder-icon">▰</span><div><h3>Personal</h3><p>6 notes · Updated today</p></div><span className="folder-arrow">↗</span></article><article className="folder-card"><span className="folder-icon folder-yellow">▰</span><div><h3>Workspace</h3><p>4 notes · Updated yesterday</p></div><span className="folder-arrow">↗</span></article><article className="folder-card"><span className="folder-icon folder-green">▰</span><div><h3>Reading list</h3><p>2 notes · Updated Oct 21</p></div><span className="folder-arrow">↗</span></article></section><section className="section-heading"><div><h2>All notes</h2><p>Everything you’ve been thinking about</p></div></section><section className="note-grid">{filteredNotes.map(note => <article className={`note-card ${note.color}`} key={note.title}><div className="note-meta"><span>{note.category}</span><button aria-label="More options">···</button></div><h3>{note.title}</h3><p>{note.excerpt}</p><div className="note-footer"><span className="note-date">◷ &nbsp;{note.date}</span><span className="note-link">↗</span></div></article>)}</section></>}
    {activePage === 'Calendar' && <section className="calendar-card"><div className="calendar-title"><div><h2>October 2024</h2><p>A gentle look at what’s ahead</p></div><div><button className="calendar-arrow">‹</button><button className="calendar-arrow">›</button></div></div><div className="calendar-grid"><span>MON</span><span>TUE</span><span>WED</span><span>THU</span><span>FRI</span><span>SAT</span><span>SUN</span>{Array.from({ length: 35 }, (_, i) => { const day = i - 1; return <button key={i} className={`${day < 1 || day > 31 ? 'muted-day' : ''} ${selectedDay === day ? 'current-day' : ''}`} onClick={() => day > 0 && day <= 31 && setSelectedDay(day)}>{day < 1 ? 30 + day : day > 31 ? day - 31 : day}{[7, 14, 24].includes(day) && <i />}</button> })}</div><div className="upcoming"><h3>Coming up</h3><div><span className="event-dot" /><b>Weekly reflection</b><small>Today · 4:00 PM</small><span className="event-kind">PERSONAL</span></div><div><span className="event-dot peach-dot" /><b>Project brainstorm</b><small>Tomorrow · 10:30 AM</small><span className="event-kind">WORKSPACE</span></div></div></section>}
    {activePage === 'Dashboard' && <><section className="stats-grid"><article><span>NOTES CAPTURED</span><b>128</b><small>↑ 12 this month</small></article><article><span>IDEAS CONNECTED</span><b>36</b><small>Across 8 mind maps</small></article><article><span>FOCUS STREAK</span><b>7 days</b><small>Keep your rhythm going</small></article></section><section className="dashboard-panel"><h2>Your week at a glance</h2><p>You’ve been showing up for your thoughts. That’s something to be proud of.</p><div className="bar-chart">{[35, 60, 48, 82, 50, 72, 28].map((height, i) => <div key={i}><span style={{ height: `${height}%` }} /><small>{['M', 'T', 'W', 'T', 'F', 'S', 'S'][i]}</small></div>)}</div></section></>}
    {activePage === 'Settings' && <section className="settings-card"><h2>Your space</h2><p>A few things to make Khataa feel like yours.</p>{[['Your name', 'Alex Morgan'], ['Email address', 'alex@example.com'], ['Appearance', 'Light'], ['Default note view', 'Comfortable']].map(([label, value]) => <div className="setting-row" key={label}><span>{label}</span><button>{value} <i>⌄</i></button></div>)}<div className="setting-row"><span>Daily reminder</span><button className="toggle"><i /></button></div></section>}
  </main>
}

function HomePage() {
  const [activePage, setActivePage] = useState<Page>('Home')
  const [query, setQuery] = useState('')
  const [, setNoteCount] = useState(0)
  const onCreate = () => setNoteCount((count) => count + 1)
  const navProps = { activePage, onNavigate: setActivePage }
  return <><div className="laptop-shell"><LaptopApp {...navProps} query={query} onQueryChange={setQuery}><Content activePage={activePage} query={query} onCreate={onCreate} /></LaptopApp></div><div className="mobile-shell"><MobileApp {...navProps}><Content activePage={activePage} query={query} onCreate={onCreate} /></MobileApp></div></>
}

export default HomePage
