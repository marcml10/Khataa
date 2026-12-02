import type {
  CalendarDaySummary,
  DashboardStats,
  Folder,
  FolderSummary,
  MindMap,
  Note,
  WeeklyActivityPoint,
} from './contracts.ts'
import { noteBodyToPlainText } from './note-body.ts'

const WEEKDAY_LABELS: ReadonlyArray<WeeklyActivityPoint['label']> = [
  'M',
  'T',
  'W',
  'T',
  'F',
  'S',
  'S',
]

function toIsoDateUtc(date: Date): string {
  return date.toISOString().slice(0, 10)
}

function addUtcDays(isoDate: string, deltaDays: number): string {
  const base = new Date(`${isoDate}T00:00:00.000Z`)
  base.setUTCDate(base.getUTCDate() + deltaDays)
  return toIsoDateUtc(base)
}

export function deriveExcerpt(body: string, maxLength = 160): string {
  const text = noteBodyToPlainText(body)
  const normalized = text.replace(/\s+/g, ' ').trim()
  if (normalized.length <= maxLength) return normalized
  return `${normalized.slice(0, maxLength - 1).trimEnd()}…`
}

export function deriveFolderSummaries(
  folders: readonly Folder[],
  notes: readonly Note[],
): FolderSummary[] {
  const grouped = new Map<string, { count: number; latest: string | null }>()

  for (const note of notes) {
    const current = grouped.get(note.folderId)
    if (!current) {
      grouped.set(note.folderId, { count: 1, latest: note.updatedAt })
      continue
    }
    current.count += 1
    if (current.latest === null || note.updatedAt > current.latest) {
      current.latest = note.updatedAt
    }
  }

  return folders.map((folder) => {
    const stats = grouped.get(folder.id)
    return {
      folderId: folder.id,
      slug: folder.slug,
      name: folder.name,
      noteCount: stats?.count ?? 0,
      latestUpdatedAt: stats?.latest ?? null,
    }
  })
}

export function deriveCalendarDaySummaries(
  notes: readonly Note[],
  yearMonth?: string,
): CalendarDaySummary[] {
  const counts = new Map<string, number>()

  for (const note of notes) {
    if (!note.scheduledFor) continue
    if (yearMonth && !note.scheduledFor.startsWith(yearMonth)) continue
    counts.set(note.scheduledFor, (counts.get(note.scheduledFor) ?? 0) + 1)
  }

  return Array.from(counts.entries())
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, noteCount]) => ({ date, noteCount }))
}

function computeFocusStreak(activeDates: ReadonlySet<string>, todayIso: string): number {
  let cursor = activeDates.has(todayIso) ? todayIso : addUtcDays(todayIso, -1)
  if (!activeDates.has(cursor)) return 0

  let streak = 0
  while (activeDates.has(cursor)) {
    streak += 1
    cursor = addUtcDays(cursor, -1)
  }
  return streak
}

function startOfUtcWeekMonday(todayIso: string): string {
  const date = new Date(`${todayIso}T00:00:00.000Z`)
  const day = date.getUTCDay()
  const mondayOffset = day === 0 ? -6 : 1 - day
  return addUtcDays(todayIso, mondayOffset)
}

function countNonDeletedElements(elements: readonly Record<string, unknown>[]): number {
  let count = 0
  for (const element of elements) {
    if (element.isDeleted !== true) count += 1
  }
  return count
}

export function deriveDashboardStats(
  notes: readonly Note[],
  mindMaps: readonly MindMap[],
  referenceNow: Date = new Date(),
): DashboardStats {
  const todayIso = toIsoDateUtc(referenceNow)
  const monthPrefix = todayIso.slice(0, 7)
  const mondayIso = startOfUtcWeekMonday(todayIso)

  const activeDates = new Set<string>()
  const dayCounts = new Map<string, number>()
  let notesThisMonth = 0

  for (const note of notes) {
    const createdDay = note.createdAt.slice(0, 10)
    const updatedDay = note.updatedAt.slice(0, 10)
    activeDates.add(createdDay)
    activeDates.add(updatedDay)
    dayCounts.set(createdDay, (dayCounts.get(createdDay) ?? 0) + 1)
    if (note.createdAt.startsWith(monthPrefix)) {
      notesThisMonth += 1
    }
  }

  const weekDates = WEEKDAY_LABELS.map((_, index) => addUtcDays(mondayIso, index))
  const rawCounts = weekDates.map((date) => dayCounts.get(date) ?? 0)
  const maxCount = Math.max(0, ...rawCounts)

  const weeklyActivity: WeeklyActivityPoint[] = WEEKDAY_LABELS.map((label, index) => {
    const count = rawCounts[index] ?? 0
    return {
      label,
      date: weekDates[index]!,
      count,
      heightPct: maxCount === 0 ? 0 : Math.round((count / maxCount) * 100),
    }
  })

  let ideasConnected = 0
  for (const mindMap of mindMaps) {
    ideasConnected += countNonDeletedElements(mindMap.elements)
  }

  return {
    notesCaptured: notes.length,
    notesThisMonth,
    ideasConnected,
    mindMapCount: mindMaps.length,
    focusStreakDays: computeFocusStreak(activeDates, todayIso),
    weeklyActivity,
  }
}

export interface CalendarGridCell {
  isoDate: string
  day: number
  inMonth: boolean
}

export function shiftCalendarMonth(
  year: number,
  monthIndex: number,
  deltaMonths: number,
): { year: number; monthIndex: number; yearMonth: string } {
  const shifted = new Date(Date.UTC(year, monthIndex + deltaMonths, 1))
  const nextYear = shifted.getUTCFullYear()
  const nextMonthIndex = shifted.getUTCMonth()
  const monthPart = String(nextMonthIndex + 1).padStart(2, '0')
  return {
    year: nextYear,
    monthIndex: nextMonthIndex,
    yearMonth: `${nextYear}-${monthPart}`,
  }
}

export function buildCalendarMonthGrid(year: number, monthIndex: number): CalendarGridCell[] {
  const firstOfMonth = new Date(Date.UTC(year, monthIndex, 1))
  const startWeekday = (firstOfMonth.getUTCDay() + 6) % 7 // Monday = 0, Sunday = 6
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate()
  const totalCells = startWeekday + daysInMonth > 35 ? 42 : 35

  const cells: CalendarGridCell[] = []
  for (let index = 0; index < totalCells; index++) {
    const cellDate = new Date(Date.UTC(year, monthIndex, 1 - startWeekday + index))
    cells.push({
      isoDate: cellDate.toISOString().slice(0, 10),
      day: cellDate.getUTCDate(),
      inMonth: cellDate.getUTCFullYear() === year && cellDate.getUTCMonth() === monthIndex,
    })
  }
  return cells
}
