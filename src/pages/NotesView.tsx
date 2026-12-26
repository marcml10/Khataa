import { ViewTransition, startTransition, useMemo, useState } from 'react'
import { useUiStore } from '../client/store/uiStore.ts'
import { NumericBadge, TagBadge } from '../components/khataa/Badge.tsx'
import { DangerButton, PrimaryButton, SecondaryButton } from '../components/khataa/Button.tsx'
import { Icon } from '../components/khataa/Icon.tsx'
import { SearchField } from '../components/khataa/Input.tsx'
import { TabList, TabPanel, TabTrigger, Tabs } from '../components/khataa/Tabs.tsx'
import { MAX_NOTE_BODY_LENGTH } from '../shared/note-body.ts'
import { deriveAutoMapFromNote } from '../shared/note-to-map.ts'
import { deriveExcerpt } from '../shared/selectors.ts'
import PlateNoteEditor from './components/PlateNoteEditor.tsx'
import type { Note } from './types.ts'

export interface NotesViewProps {
  notes: readonly Note[]
  onCreateNote: () => void
  onUpdateNote: (note: Note) => void
  onDeleteNote: (id: string) => void
  onOpenInMindmaps: (note: Note) => void
}

export default function NotesView({
  notes,
  onCreateNote,
  onUpdateNote,
  onDeleteNote,
  onOpenInMindmaps,
}: NotesViewProps) {
  const activeNoteId = useUiStore((state) => state.activeNoteId)
  const setActiveNoteId = useUiStore((state) => state.setActiveNoteId)
  const tagFilter = useUiStore((state) => state.notesTagFilter)
  const setTagFilter = useUiStore((state) => state.setNotesTagFilter)

  const [railQuery, setRailQuery] = useState('')
  const [viewMode, setViewMode] = useState<'note' | 'mindmap'>('note')
  const [confirmDelete, setConfirmDelete] = useState(false)

  const allTags = useMemo(() => {
    const counts = new Map<string, number>()
    for (const note of notes) {
      for (const tag of note.tags ?? []) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1)
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)
  }, [notes])

  const filteredNotes = useMemo(() => {
    const q = railQuery.trim().toLowerCase().replace(/^#/, '')
    return notes
      .filter((note) => {
        if (tagFilter && !(note.tags ?? []).includes(tagFilter)) return false
        if (!q) return true
        return (
          note.title.toLowerCase().includes(q) ||
          note.excerpt.toLowerCase().includes(q) ||
          (note.tags ?? []).some((tag) => tag.toLowerCase().includes(q))
        )
      })
      .sort((a, b) => b.updatedAt - a.updatedAt)
  }, [notes, railQuery, tagFilter])

  const activeNote =
    notes.find((note) => note.id === activeNoteId) ?? filteredNotes[0] ?? notes[0] ?? null

  const autoGraph = useMemo(
    () => (activeNote ? deriveAutoMapFromNote(activeNote.title, activeNote.body) : { nodes: [], edges: [] }),
    [activeNote],
  )

  const handleTitleChange = (title: string) => {
    if (!activeNote) return
    onUpdateNote({ ...activeNote, title, updatedAt: Date.now() })
  }

  const handleBodyChange = (body: string) => {
    if (!activeNote) return
    onUpdateNote({
      ...activeNote,
      body,
      excerpt: deriveExcerpt(body) || 'No writing yet.',
      updatedAt: Date.now(),
    })
  }

  const handleViewChange = (next: string) => {
    startTransition(() => {
      setViewMode(next === 'mindmap' ? 'mindmap' : 'note')
    })
  }

  return (
    <div className="flex min-h-0 flex-1">
      {/* Left contextual rail (w-72) */}
      <aside className="flex w-72 shrink-0 flex-col gap-4 border-r border-outline-variant bg-surface-container-low p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-headline-md text-on-surface">All notes</h2>
          <PrimaryButton onClick={onCreateNote} className="px-3 py-1.5 text-label-sm">
            <Icon name="add" size={16} />
            <span>New note</span>
          </PrimaryButton>
        </div>

        <SearchField
          label="Filter notes"
          placeholder="Filter notes or #tags…"
          value={railQuery}
          onChange={(event) => setRailQuery(event.target.value)}
        />

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by tag">
          <button
            type="button"
            aria-pressed={tagFilter === null}
            onClick={() => setTagFilter(null)}
            className={`rounded-full border px-2.5 py-0.5 text-label-sm transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              tagFilter === null
                ? 'border-primary bg-primary text-on-primary'
                : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            All ({notes.length})
          </button>
          {allTags.map(([tag]) => {
            const active = tagFilter === tag
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={active}
                onClick={() => setTagFilter(active ? null : tag)}
                className={`rounded-full border px-2.5 py-0.5 text-label-sm transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  active
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container'
                }`}
              >
                {tag[0]?.toUpperCase()}
                {tag.slice(1)}
              </button>
            )
          })}
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-0.5">
          {filteredNotes.map((note) => {
            const selected = activeNote?.id === note.id
            return (
              <button
                key={note.id}
                type="button"
                aria-current={selected ? 'true' : undefined}
                onClick={() => {
                  setConfirmDelete(false)
                  startTransition(() => setActiveNoteId(note.id))
                }}
                className={`flex w-full flex-col gap-1.5 rounded border p-3 text-left transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  selected
                    ? 'border-primary bg-surface-container-lowest'
                    : 'border-outline-variant bg-surface-container-lowest/70 hover:bg-surface-container'
                }`}
              >
                <span className="truncate text-title-md text-on-surface">{note.title || 'Untitled note'}</span>
                <p className="line-clamp-2 text-label-sm text-on-surface-variant">{note.excerpt}</p>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                    {note.date}
                  </span>
                  {note.syncedMap ? (
                    <TagBadge className="bg-surface-container text-primary">Synced map</TagBadge>
                  ) : note.tags?.[0] ? (
                    <TagBadge>#{note.tags[0]}</TagBadge>
                  ) : null}
                </div>
              </button>
            )
          })}
          {filteredNotes.length === 0 && (
            <p className="py-6 text-center text-body-md text-on-surface-variant">
              No notes match your filter.
            </p>
          )}
        </div>
      </aside>

      {/* Main editor / auto-map stage */}
      <main className="flex min-w-0 flex-1 flex-col bg-surface-container-lowest">
        {activeNote ? (
          <Tabs value={viewMode} onValueChange={handleViewChange} className="flex min-h-0 flex-1 flex-col">
            <div className="flex items-center justify-between gap-4 border-b border-outline-variant px-6 py-3">
              <div className="flex items-center gap-4">
                <TabList aria-label="Note view mode">
                  <TabTrigger value="note">
                    <Icon name="description" size={16} />
                    <span>Note</span>
                  </TabTrigger>
                  <TabTrigger value="mindmap">
                    <Icon name="account_tree" size={16} />
                    <span>Excalidraw Map</span>
                    <NumericBadge>{autoGraph.nodes.length}</NumericBadge>
                  </TabTrigger>
                </TabList>

                <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                  {activeNote.date}
                </span>
                {activeNote.tags?.[0] && <TagBadge>#{activeNote.tags[0]}</TagBadge>}
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-container px-2.5 py-1 text-label-sm text-primary">
                  <Icon name="sync" size={14} />
                  <span>Excalidraw live sync</span>
                </span>
                <SecondaryButton
                  onClick={() => onOpenInMindmaps(activeNote)}
                  className="px-3 py-1.5 text-label-sm"
                >
                  <Icon name="open_in_full" size={15} />
                  <span>Open in Mindmaps</span>
                </SecondaryButton>
                {confirmDelete ? (
                  <div className="flex items-center gap-1.5">
                    <DangerButton
                      className="px-2.5 py-1.5 text-label-sm"
                      onClick={() => {
                        setConfirmDelete(false)
                        onDeleteNote(activeNote.id)
                      }}
                    >
                      Confirm delete
                    </DangerButton>
                    <SecondaryButton
                      className="px-2.5 py-1.5 text-label-sm"
                      onClick={() => setConfirmDelete(false)}
                    >
                      Cancel
                    </SecondaryButton>
                  </div>
                ) : (
                  <SecondaryButton
                    className="px-3 py-1.5 text-label-sm text-error"
                    onClick={() => setConfirmDelete(true)}
                  >
                    Delete
                  </SecondaryButton>
                )}
              </div>
            </div>

            <TabPanel value="note" className="min-h-0 flex-1 overflow-y-auto">
              <ViewTransition key={`note-${activeNote.id}`} enter="vt-panel-enter" default="none">
                <article className="mx-auto flex w-full max-w-4xl flex-col gap-4 p-8">
                  <span className="font-mono text-mono-sm tracking-wider text-on-surface-variant uppercase">
                    H1 · Note title
                  </span>
                  <input
                    aria-label="Note title"
                    value={activeNote.title}
                    onChange={(event) => handleTitleChange(event.target.value)}
                    placeholder="Untitled note…"
                    className="w-full border-b border-outline-variant bg-transparent pb-2 font-display text-display-lg text-on-surface placeholder:text-on-surface-variant focus-visible:border-primary focus-visible:outline-none"
                  />
                  <PlateNoteEditor
                    sessionKey={activeNote.id}
                    initialValue={activeNote.body}
                    ariaLabel="Note body"
                    placeholder="Start writing your note…"
                    tooLarge={activeNote.body.length > MAX_NOTE_BODY_LENGTH}
                    onChange={handleBodyChange}
                  />
                </article>
              </ViewTransition>
            </TabPanel>

            <TabPanel value="mindmap" className="dotted-canvas min-h-0 flex-1 overflow-auto p-6">
              <ViewTransition key={`map-${activeNote.id}`} enter="vt-fade-in" default="none">
                <section className="flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-headline-md text-on-surface">
                        Auto-generated Excalidraw preview
                      </h2>
                      <p className="text-body-md text-on-surface-variant">
                        Derived live from headings, blockquotes, and bullet lists in “{activeNote.title}”.
                      </p>
                    </div>
                    <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      {autoGraph.nodes.length} nodes · 100%
                    </span>
                  </div>

                  <div className="relative min-h-[500px] overflow-auto rounded border border-outline-variant bg-surface-container-lowest/70 p-6">
                    <div
                      className="relative"
                      style={{
                        width: `${Math.max(760, ...autoGraph.nodes.map((n) => n.x + 240))}px`,
                        height: `${Math.max(460, ...autoGraph.nodes.map((n) => n.y + 100))}px`,
                      }}
                    >
                      <svg
                        className="pointer-events-none absolute inset-0 h-full w-full"
                        aria-hidden="true"
                      >
                        {autoGraph.edges.map((edge) => {
                          const from = autoGraph.nodes.find((n) => n.id === edge.from)
                          const to = autoGraph.nodes.find((n) => n.id === edge.to)
                          if (!from || !to) return null
                          const x1 = from.x + (from.kind === 'root' ? 120 : 105)
                          const y1 = from.y + 52
                          const x2 = to.x + 105
                          const y2 = to.y
                          return (
                            <path
                              key={`${edge.from}-${edge.to}`}
                              d={`M ${x1} ${y1} C ${x1} ${(y1 + y2) / 2}, ${x2} ${(y1 + y2) / 2}, ${x2} ${y2}`}
                              fill="none"
                              stroke="#72739E"
                              strokeWidth="2"
                            />
                          )
                        })}
                      </svg>

                      {autoGraph.nodes.map((node) => {
                        const styleClass =
                          node.kind === 'root'
                            ? 'w-60 border-2 border-primary bg-primary text-on-primary'
                            : node.kind === 'section'
                              ? 'w-[210px] border-2 border-tertiary bg-surface-container-lowest text-on-surface'
                              : node.kind === 'quote'
                                ? 'w-[210px] border-2 border-secondary bg-surface-container-low text-on-surface'
                                : 'w-[210px] border border-outline-variant bg-surface-container-lowest text-on-surface'
                        return (
                          <div
                            key={node.id}
                            style={{ left: `${node.x}px`, top: `${node.y}px` }}
                            className={`absolute rounded p-3 ${styleClass}`}
                          >
                            <div className="mb-1 font-mono text-[10px] uppercase opacity-75">
                              {node.kind === 'root' ? 'ROOT NODE' : node.kind}
                            </div>
                            <div className="line-clamp-2 text-label-sm font-semibold">{node.label}</div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </section>
              </ViewTransition>
            </TabPanel>
          </Tabs>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <h2 className="font-display text-headline-md text-on-surface">No note selected</h2>
            <p className="max-w-sm text-body-md text-on-surface-variant">
              Create your first note to write in Markdown and watch an Excalidraw map form live.
            </p>
            <PrimaryButton onClick={onCreateNote}>
              <Icon name="add" size={18} />
              <span>New note</span>
            </PrimaryButton>
          </div>
        )}
      </main>
    </div>
  )
}
