import { useMemo, useState, type KeyboardEvent } from 'react'
import { Icon } from '../../../components/khataa/Icon.tsx'
import { TagBadge } from '../../../components/khataa/Badge.tsx'
import { PrimaryButton } from '../../../components/khataa/Button.tsx'
import type { Note } from '../../../pages/types.ts'
import { noteBodyToPlainText } from '../../../shared/note-body.ts'
import { useUiStore } from '../../store/uiStore.ts'

export interface CommandPaletteProps {
  notes: readonly Note[]
  onSelectNote: (note: Note) => void
  onCreateNote?: () => void
}

export default function CommandPalette({
  notes,
  onSelectNote,
  onCreateNote,
}: CommandPaletteProps) {
  const open = useUiStore((state) => state.cmdKOpen)
  const setOpen = useUiStore((state) => state.setCmdKOpen)
  const query = useUiStore((state) => state.searchQuery)
  const setQuery = useUiStore((state) => state.setSearchQuery)
  const [selectedIndex, setSelectedIndex] = useState(0)

  const matches = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return notes.slice(0, 8)
    return notes
      .filter(
        (note) =>
          note.title.toLowerCase().includes(term) ||
          noteBodyToPlainText(note.body).toLowerCase().includes(term) ||
          note.category.toLowerCase().includes(term) ||
          (note.tags ?? []).some((tag) => tag.toLowerCase().includes(term)),
      )
      .slice(0, 8)
  }, [notes, query])

  if (!open) return null

  const activeIndex = matches.length === 0 ? -1 : Math.min(selectedIndex, matches.length - 1)

  const closePalette = () => {
    setSelectedIndex(0)
    setOpen(false)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      closePalette()
      return
    }
    if (event.key === 'ArrowDown' && matches.length > 0) {
      event.preventDefault()
      setSelectedIndex((current) => (current + 1) % matches.length)
      return
    }
    if (event.key === 'ArrowUp' && matches.length > 0) {
      event.preventDefault()
      setSelectedIndex((current) => (current - 1 + matches.length) % matches.length)
      return
    }
    if (event.key === 'Enter' && activeIndex >= 0) {
      const target = matches[activeIndex]
      if (target) {
        event.preventDefault()
        closePalette()
        onSelectNote(target)
      }
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-inverse-surface/35 pt-24"
      role="presentation"
      onClick={closePalette}
    >
      <section
        className="w-full max-w-xl overflow-hidden rounded border-2 border-primary bg-surface-container-lowest shadow-lg"
        role="dialog"
        aria-modal="true"
        aria-label="Search notes"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-outline-variant px-4 py-3">
          <Icon name="search" size={18} className="text-on-surface-variant" />
          <input
            aria-label="Command palette search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setSelectedIndex(0)
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search notes by title, content, or #tag…"
            autoComplete="off"
            autoFocus
            className="w-full bg-transparent text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none"
          />
          <kbd className="rounded-sm border border-outline-variant bg-surface-container px-1.5 py-0.5 font-mono text-[11px] text-on-surface-variant">
            ESC
          </kbd>
        </div>

        <div
          className="max-h-96 overflow-y-auto p-2"
          style={{ overscrollBehavior: 'contain' }}
          role="listbox"
          aria-label="Matching notes"
        >
          {matches.map((note, index) => (
            <button
              key={note.id}
              type="button"
              role="option"
              aria-selected={index === activeIndex}
              onClick={() => {
                closePalette()
                onSelectNote(note)
              }}
              className={`flex w-full items-center justify-between gap-3 rounded-[6px] px-3 py-2.5 text-left transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                index === activeIndex
                  ? 'bg-surface-container text-on-surface'
                  : 'text-on-surface hover:bg-surface-container-low'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <TagBadge>{note.tags?.[0] ? `#${note.tags[0]}` : note.category}</TagBadge>
                <span className="truncate text-title-md">{note.title}</span>
              </div>
              <span className="shrink-0 font-mono text-mono-sm text-on-surface-variant tabular-nums">
                {note.date}
              </span>
            </button>
          ))}

          {matches.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <p className="text-body-md text-on-surface-variant">
                No notes match “{query}”. Encrypted journal entries are excluded from search.
              </p>
              {onCreateNote && (
                <PrimaryButton
                  onClick={() => {
                    closePalette()
                    onCreateNote()
                  }}
                >
                  <Icon name="add" size={16} />
                  <span>Create new note</span>
                </PrimaryButton>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
