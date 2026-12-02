import { useEffect, useMemo, useState } from 'react'
import { readSessionJson, writeSessionJson } from '../client/lib/sessionStorage.ts'
import { buildCalendarMonthGrid, shiftCalendarMonth } from '../shared/selectors.ts'
import type { Note } from './types'

const WEEKDAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const
const CALENDAR_UI_SESSION_KEY = 'khataa:calendar-ui:v1'

type CalendarUiSession = {
  cursor: { year: number; monthIndex: number }
  selectedIso: string
}

function isCalendarUiSession(value: unknown): value is CalendarUiSession {
  if (!value || typeof value !== 'object') return false
  const state = value as Partial<CalendarUiSession>
  return (
    Boolean(state.cursor && typeof state.cursor === 'object') &&
    Number.isInteger(state.cursor?.year) &&
    Number.isInteger(state.cursor?.monthIndex) &&
    (state.cursor?.monthIndex ?? -1) >= 0 &&
    (state.cursor?.monthIndex ?? 12) <= 11 &&
    typeof state.selectedIso === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(state.selectedIso)
  )
}

function parseInitialMonth(initialYearMonth?: string): { year: number; monthIndex: number } {
  if (initialYearMonth && /^\d{4}-\d{2}$/.test(initialYearMonth)) {
    const [yearStr, monthStr] = initialYearMonth.split('-')
    return { year: Number(yearStr), monthIndex: Number(monthStr) - 1 }
  }
  const now = new Date()
  return { year: now.getUTCFullYear(), monthIndex: now.getUTCMonth() }
}

function formatMonthTitle(year: number, monthIndex: number): string {
  return new Date(Date.UTC(year, monthIndex, 1)).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export default function CalendarContent({
  notes = [],
  onEditNote,
  initialYearMonth,
}: {
  notes?: Note[]
  onEditNote?: (note: Note) => void
  initialYearMonth?: string
}) {
  const hasExplicitMonth = Boolean(initialYearMonth)
  const initial = useMemo(() => parseInitialMonth(initialYearMonth), [initialYearMonth])
  const [storedSession] = useState(() =>
    hasExplicitMonth ? null : readSessionJson(CALENDAR_UI_SESSION_KEY, isCalendarUiSession),
  )
  const [cursor, setCursor] = useState(() => storedSession?.cursor ?? initial)
  const [selectedIso, setSelectedIso] = useState(() => {
    if (storedSession) return storedSession.selectedIso
    const monthPart = String(initial.monthIndex + 1).padStart(2, '0')
    const dayPart = String(new Date().getUTCDate()).padStart(2, '0')
    return `${initial.year}-${monthPart}-${dayPart}`
  })

  useEffect(() => {
    if (hasExplicitMonth) return
    writeSessionJson(CALENDAR_UI_SESSION_KEY, { cursor, selectedIso } satisfies CalendarUiSession)
  }, [cursor, hasExplicitMonth, selectedIso])

  const cells = useMemo(
    () => buildCalendarMonthGrid(cursor.year, cursor.monthIndex),
    [cursor.year, cursor.monthIndex],
  )

  const scheduledDates = useMemo(() => {
    const set = new Set<string>()
    for (const note of notes) {
      if (note.scheduledFor) set.add(note.scheduledFor)
    }
    return set
  }, [notes])

  const scheduledNotes = useMemo(() => {
    const matchingDay = notes.filter((note) => note.scheduledFor === selectedIso)
    if (matchingDay.length > 0) return matchingDay
    return notes
      .filter((note): note is Note & { scheduledFor: string } => Boolean(note.scheduledFor))
      .sort((a, b) => a.scheduledFor.localeCompare(b.scheduledFor))
      .slice(0, 5)
  }, [notes, selectedIso])

  const stepMonth = (delta: number) => {
    setCursor((current) => {
      const next = shiftCalendarMonth(current.year, current.monthIndex, delta)
      setSelectedIso(`${next.yearMonth}-01`)
      return { year: next.year, monthIndex: next.monthIndex }
    })
  }

  return (
    <section className="calendar-card">
      <div className="calendar-title">
        <div>
          <h2>{formatMonthTitle(cursor.year, cursor.monthIndex)}</h2>
          <p>A gentle look at what’s ahead</p>
        </div>
        <div>
          <button
            type="button"
            className="calendar-arrow"
            aria-label="Previous month"
            onClick={() => stepMonth(-1)}
          >
            ‹
          </button>
          <button
            type="button"
            className="calendar-arrow"
            aria-label="Next month"
            onClick={() => stepMonth(1)}
          >
            ›
          </button>
        </div>
      </div>
      <div className="calendar-grid">
        {WEEKDAYS.map((day) => (
          <span key={day}>{day}</span>
        ))}
        {cells.map((cell) => {
          const hasNote = scheduledDates.has(cell.isoDate)
          const isSelected = selectedIso === cell.isoDate
          return (
            <button
              key={cell.isoDate}
              type="button"
              aria-label={cell.isoDate}
              aria-pressed={isSelected}
              className={`${!cell.inMonth ? 'muted-day' : ''} ${isSelected ? 'current-day' : ''}`}
              onClick={() => {
                if (!cell.inMonth) {
                  const [y, m] = cell.isoDate.split('-')
                  setCursor({ year: Number(y), monthIndex: Number(m) - 1 })
                }
                setSelectedIso(cell.isoDate)
              }}
            >
              {cell.day}
              {hasNote && <i data-testid={`dot-${cell.isoDate}`} />}
            </button>
          )
        })}
      </div>
      <div className="upcoming">
        <h3>Scheduled for {selectedIso}</h3>
        {scheduledNotes.length > 0 ? (
          scheduledNotes.map((note) => (
            <div key={note.id} className="upcoming-item">
              <span
                className={`event-dot ${note.color === 'peach' ? 'peach-dot' : ''}`}
              />
              {onEditNote ? (
                <button
                  type="button"
                  className="text-button upcoming-note-link"
                  onClick={() => onEditNote(note)}
                >
                  <b>{note.title}</b>
                </button>
              ) : (
                <b>{note.title}</b>
              )}
              <small>{note.scheduledFor}</small>
              <span className="event-kind">{note.category}</span>
            </div>
          ))
        ) : (
          <p className="empty-state">No notes scheduled yet. Pick a date inside any note to add it here.</p>
        )}
      </div>
    </section>
  )
}
