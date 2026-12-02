import { useMemo, useState, type KeyboardEvent } from 'react'
import type { Note } from '../../../pages/types.ts'
import { useUiStore } from '../../store/uiStore.ts'
import { noteBodyToPlainText } from '../../../shared/note-body.ts'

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
          note.category.toLowerCase().includes(term),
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
      className="cmdk-backdrop"
      role="presentation"
      onClick={closePalette}
    >
      <section
        className="cmdk-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Search notes"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="cmdk-input-row">
          <span>⌕</span>
          <input
            aria-label="Command palette search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setSelectedIndex(0)
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search notes by title, content, or folder..."
            autoFocus
          />
          <kbd>ESC</kbd>
        </div>
        <div className="cmdk-results" role="listbox" aria-label="Matching notes">
          {matches.map((note, index) => (
            <button
              key={note.id}
              type="button"
              role="option"
              aria-selected={index === activeIndex}
              className={`cmdk-item ${index === activeIndex ? 'active' : ''}`}
              onClick={() => {
                closePalette()
                onSelectNote(note)
              }}
            >
              <span className="cmdk-item-category">{note.category}</span>
              <b>{note.title}</b>
              <small>{note.date}</small>
            </button>
          ))}
          {matches.length === 0 && (
            <div className="cmdk-empty">
              <p>No notes match “{query}”.</p>
              {onCreateNote && (
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    closePalette()
                    onCreateNote()
                  }}
                >
                  ＋ Create a new note
                </button>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
