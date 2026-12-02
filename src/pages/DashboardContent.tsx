import { useMemo } from 'react'
import type { DashboardStats } from '../shared/contracts.ts'
import type { MindMap, Note } from './types'

const FALLBACK_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const

function deriveFallbackStats(notes: readonly Note[], maps: readonly MindMap[]): DashboardStats {
  const now = new Date()
  const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  const dayIndex = (dayStart.getUTCDay() + 6) % 7
  const mondayMs = dayStart.getTime() - dayIndex * 86_400_000

  const counts = [0, 0, 0, 0, 0, 0, 0]
  const monthStartMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
  let notesThisMonth = 0

  for (const note of notes) {
    if (note.updatedAt >= monthStartMs) notesThisMonth += 1
    const offset = Math.floor((note.updatedAt - mondayMs) / 86_400_000)
    if (offset >= 0 && offset < 7) counts[offset] = (counts[offset] ?? 0) + 1
  }

  const maxCount = Math.max(0, ...counts)
  const weeklyActivity = FALLBACK_LABELS.map((label, index) => {
    const date = new Date(mondayMs + index * 86_400_000).toISOString().slice(0, 10)
    const count = counts[index] ?? 0
    return {
      label,
      date,
      count,
      heightPct: maxCount === 0 ? 0 : Math.round((count / maxCount) * 100),
    }
  })

  let ideasConnected = 0
  for (const mindMap of maps) {
    ideasConnected += mindMap.elements.filter((element) => !element.isDeleted).length
  }

  return {
    notesCaptured: notes.length,
    notesThisMonth,
    ideasConnected,
    mindMapCount: maps.length,
    focusStreakDays: notes.length > 0 ? 1 : 0,
    weeklyActivity,
  }
}

export default function DashboardContent({
  stats,
  notes = [],
  maps = [],
}: {
  stats?: DashboardStats
  notes?: Note[]
  maps?: MindMap[]
}) {
  const resolved = useMemo(
    () => stats ?? deriveFallbackStats(notes, maps),
    [stats, notes, maps],
  )

  return (
    <>
      <section className="stats-grid">
        <article>
          <span>NOTES CAPTURED</span>
          <b>{resolved.notesCaptured}</b>
          <small>↑ {resolved.notesThisMonth} this month</small>
        </article>
        <article>
          <span>IDEAS CONNECTED</span>
          <b>{resolved.ideasConnected}</b>
          <small>
            Across {resolved.mindMapCount}{' '}
            {resolved.mindMapCount === 1 ? 'mind map' : 'mind maps'}
          </small>
        </article>
        <article>
          <span>FOCUS STREAK</span>
          <b>
            {resolved.focusStreakDays} {resolved.focusStreakDays === 1 ? 'day' : 'days'}
          </b>
          <small>
            {resolved.focusStreakDays > 0 ? 'Keep your rhythm going' : 'Capture a note to start'}
          </small>
        </article>
      </section>
      <section className="dashboard-panel">
        <h2>Your week at a glance</h2>
        <p>You’ve been showing up for your thoughts. That’s something to be proud of.</p>
        <div className="bar-chart">
          {resolved.weeklyActivity.map((point) => (
            <div key={point.date} title={`${point.date}: ${point.count}`}>
              <span style={{ height: `${point.heightPct}%` }} />
              <small>{point.label}</small>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
