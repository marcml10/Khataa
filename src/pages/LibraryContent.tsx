import { useEffect, useMemo, useState } from 'react'
import { readSessionJson, writeSessionJson } from '../client/lib/sessionStorage.ts'
import NoteCard from './components/NoteCard'
import type { LibraryFilter, MindMap, Note } from './types'

const LIBRARY_UI_SESSION_KEY = 'khataa:library-ui:v1'
type LibrarySortOrder = 'recent' | 'asc' | 'desc'
type LibraryUiSession = { sortOrder: LibrarySortOrder; selectedCategory: string | null }

function isLibraryUiSession(value: unknown): value is LibraryUiSession {
  if (!value || typeof value !== 'object') return false
  const state = value as Partial<LibraryUiSession>
  const validSort = state.sortOrder === 'recent' || state.sortOrder === 'asc' || state.sortOrder === 'desc'
  const validCategory =
    state.selectedCategory === null ||
    state.selectedCategory === 'PERSONAL' ||
    state.selectedCategory === 'WORKSPACE' ||
    state.selectedCategory === 'READING'
  return validSort && validCategory
}

export default function LibraryContent({ notes, maps, query, canManage, filter, setFilter, onDelete, onShare, onEdit, onOpenMap }: { notes: Note[]; maps: MindMap[]; query: string; canManage: boolean; filter: LibraryFilter; setFilter: (filter: LibraryFilter) => void; onDelete: (id: string) => void; onShare: () => void; onEdit: (note: Note) => void; onOpenMap: (mindMap: MindMap) => void }) {
  const [initialUi] = useState(() => readSessionJson(LIBRARY_UI_SESSION_KEY, isLibraryUiSession))
  const [sortOrder, setSortOrder] = useState<LibrarySortOrder>(() => initialUi?.sortOrder ?? 'recent')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(() => initialUi?.selectedCategory ?? null)

  useEffect(() => {
    writeSessionJson(LIBRARY_UI_SESSION_KEY, { sortOrder, selectedCategory } satisfies LibraryUiSession)
  }, [sortOrder, selectedCategory])
  const visibleNotes = useMemo(
    () =>
      notes.filter(
        (note) =>
          (!selectedCategory || note.category === selectedCategory) &&
          note.title.toLowerCase().includes(query.toLowerCase()),
      ),
    [notes, query, selectedCategory],
  )
  const sortedNotes = useMemo(() => [...visibleNotes].sort((a, b) => sortOrder === 'recent' ? b.updatedAt - a.updatedAt : sortOrder === 'asc' ? a.title.localeCompare(b.title) : b.title.localeCompare(a.title)), [visibleNotes, sortOrder])
  const sortedMaps = useMemo(() => [...maps].sort((a, b) => b.updatedAt - a.updatedAt), [maps])
  const folders = [{ name: 'Personal', category: 'PERSONAL', color: '' }, { name: 'Workspace', category: 'WORKSPACE', color: 'folder-yellow' }, { name: 'Reading list', category: 'READING', color: 'folder-green' }]
  return <>
    <section className="library-toolbar"><div className="filter-pills" role="group" aria-label="Library content filters">
      <button className={!canManage || filter === 'all' ? 'pill selected' : 'pill'} aria-pressed={!canManage || filter === 'all'} onClick={() => { if (canManage) { setFilter('all'); setSelectedCategory(null) } }}>All notes <span>{canManage ? notes.length : 12}</span></button>
      <button className={canManage && filter === 'notes' ? 'pill selected' : 'pill'} aria-pressed={canManage && filter === 'notes'} onClick={() => canManage && setFilter('notes')}>Notes <span>{canManage ? notes.length : 8}</span></button>
      <button className={canManage && filter === 'maps' ? 'pill selected' : 'pill'} aria-pressed={canManage && filter === 'maps'} onClick={() => canManage && setFilter('maps')}>Mind maps <span>{canManage ? maps.length : 4}</span></button>
    </div>{canManage ? <label className="sort-control"><span>Sort</span><select className="sort-button" aria-label="Sort notes" value={sortOrder} onChange={(event) => setSortOrder(event.target.value as 'recent' | 'asc' | 'desc')}><option value="recent">Recently edited</option><option value="asc">Title A–Z</option><option value="desc">Title Z–A</option></select></label> : <button className="sort-button">↕ &nbsp; Recently edited</button>}</section>
    {(!canManage || filter === 'all') && <section className="folder-grid">{folders.map((folder, index) => {
      const active = selectedCategory === folder.category
      return <button type="button" className={`folder-card ${active ? 'folder-card-active' : ''}`} aria-pressed={active} key={folder.name} onClick={() => canManage && setSelectedCategory(active ? null : folder.category)}><span className={`folder-icon ${folder.color}`}>▰</span><div><h3>{folder.name}</h3><p>{canManage ? `${notes.filter((note) => note.category === folder.category).length} notes · Updated recently` : ['6 notes · Updated today', '4 notes · Updated yesterday', '2 notes · Updated Oct 21'][index]}</p></div><span className="folder-arrow">↗</span></button>
    })}</section>}
    {(!canManage || filter !== 'maps') && <><section className="section-heading"><div><h2>{selectedCategory ? `${folders.find((f) => f.category === selectedCategory)?.name ?? 'Folder'} notes` : 'All notes'}</h2><p>Everything you’ve been thinking about</p></div>{selectedCategory && <button type="button" className="text-button" onClick={() => setSelectedCategory(null)}>Show all</button>}</section><section className="note-grid">{sortedNotes.map((note) => <NoteCard key={note.id} note={note} canManage={canManage} onDelete={onDelete} onShare={onShare} onEdit={onEdit} />)}{sortedNotes.length === 0 && <p className="empty-state">No notes match “{query}”. Try another search.</p>}</section></>}
    {canManage && filter !== 'notes' && <><section className="section-heading mindmap-heading"><div><h2>Mind maps</h2><p>Your connected ideas</p></div></section>{sortedMaps.length > 0 ? <section className="map-library-grid">{sortedMaps.map((mindMap) => { const elementCount = mindMap.elements.filter((element) => !element.isDeleted).length; return <button className="map-library-card" key={mindMap.id} aria-label={`Open mind map ${mindMap.title}`} onClick={() => onOpenMap(mindMap)}><span className="map-library-thumbnail">{mindMap.thumbnail ? <img src={mindMap.thumbnail} alt="" /> : <span>Whiteboard</span>}</span><span className="map-library-card-copy"><b>{mindMap.title}</b><small>{elementCount > 0 ? `${elementCount} elements` : 'Blank map'} · Open to edit</small></span><span className="folder-arrow">↗</span></button> })}</section> : <p className="empty-state">No mind maps yet.</p>}</>}
  </>
}
