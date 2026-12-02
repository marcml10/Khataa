import NoteCard from './components/NoteCard'
import MapPreview from './components/MapPreview'
import type { LibraryFilter, MindMap, Note, Page } from './types'

export default function HomeContent({
  notes,
  maps = [],
  query,
  canManage,
  onDelete,
  onShare,
  onEdit,
  onNavigate,
  setLibraryFilter,
  onOpenMap,
}: {
  notes: Note[]
  maps?: MindMap[]
  query: string
  canManage: boolean
  onDelete: (id: string) => void
  onShare: () => void
  onEdit: (note: Note) => void
  onNavigate: (page: Page) => void
  setLibraryFilter: (filter: LibraryFilter) => void
  onOpenMap?: (mindMap: MindMap) => void
}) {
  const visibleNotes = notes.filter((note) =>
    note.title.toLowerCase().includes(query.toLowerCase()),
  )
  const latestMap = maps[0]

  return (
    <>
      <section className="welcome-card">
        <div className="welcome-copy">
          <span className="welcome-label">A THOUGHT FOR TODAY</span>
          <h2>
            “Almost everything will work again if you unplug it for a few minutes, including you.”
          </h2>
          <span className="welcome-author">— Anne Lamott</span>
        </div>
        <div className="sun-art" aria-hidden="true">
          <i />
          <b />
          <span>✳</span>
        </div>
      </section>
      <section className="section-heading">
        <div>
          <h2>Pick up where you left off</h2>
          <p>Your recent notes and ideas</p>
        </div>
        <button className="text-button" onClick={() => onNavigate('Library')}>
          See all <span>↗</span>
        </button>
      </section>
      <section className="note-grid">
        {visibleNotes.map((note) => (
          <NoteCard
            key={note.id}
            note={note}
            canManage={canManage}
            onDelete={onDelete}
            onShare={onShare}
            onEdit={onEdit}
          />
        ))}
        {visibleNotes.length === 0 && (
          <p className="empty-state">No notes match “{query}”. Try another search.</p>
        )}
      </section>
      <section className="section-heading mindmap-heading">
        <div>
          <h2>Your thoughts, connected</h2>
          <p>A mind map in progress</p>
        </div>
        <button
          className="text-button"
          onClick={() => {
            if (latestMap && onOpenMap) {
              onOpenMap(latestMap)
              return
            }
            if (canManage) setLibraryFilter('maps')
            onNavigate('Library')
          }}
        >
          Open map <span>↗</span>
        </button>
      </section>
      <MapPreview mindMap={latestMap} onOpen={onOpenMap} />
    </>
  )
}
