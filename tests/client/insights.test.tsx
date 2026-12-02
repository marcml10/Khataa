import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/App'
import type { ApiClient } from '../../src/client/api/client'
import AppProviders from '../../src/client/providers/AppProviders'
import CalendarContent from '../../src/pages/CalendarContent'
import DashboardContent from '../../src/pages/DashboardContent'
import LibraryContent from '../../src/pages/LibraryContent'
import SettingsContent from '../../src/pages/SettingsContent'
import type { Note } from '../../src/pages/types'
import { WorkspaceIdSchema, type WorkspaceSettings } from '../../src/shared/contracts'
import { buildCalendarMonthGrid } from '../../src/shared/selectors'

const WORKSPACE_ID = WorkspaceIdSchema.parse('11111111-1111-4111-8111-111111111111')

describe('PR-7 Calendar, Dashboard, and Settings', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  it('builds Monday-first calendar grids across leap years and 31-day months', () => {
    const feb2024 = buildCalendarMonthGrid(2024, 1) // Leap year Feb (29 days)
    expect(feb2024.filter((cell) => cell.inMonth)).toHaveLength(29)
    expect(feb2024[0]?.isoDate).toBe('2024-01-29') // 2024-02-01 is Thursday

    const feb2026 = buildCalendarMonthGrid(2026, 1) // Non-leap Feb (28 days)
    expect(feb2026.filter((cell) => cell.inMonth)).toHaveLength(28)

    const oct2026 = buildCalendarMonthGrid(2026, 9) // 31 days
    expect(oct2026.filter((cell) => cell.inMonth)).toHaveLength(31)
  })

  it('navigates months, highlights scheduled dates, and lists scheduled notes', () => {
    const onEditNote = vi.fn()
    const notes: Note[] = [
      {
        id: 'n1',
        updatedAt: 1,
        title: 'Quarter kickoff',
        category: 'WORKSPACE',
        date: 'Oct 15',
        color: 'peach',
        excerpt: 'Kickoff notes',
        body: 'Kickoff notes',
        scheduledFor: '2026-10-15',
      },
    ]

    render(
      <CalendarContent notes={notes} onEditNote={onEditNote} initialYearMonth="2026-10" />,
    )

    expect(screen.getByRole('heading', { name: 'October 2026' })).toBeInTheDocument()
    expect(screen.getByTestId('dot-2026-10-15')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '2026-10-15' }))
    expect(screen.getByText('Quarter kickoff')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Quarter kickoff' }))
    expect(onEditNote).toHaveBeenCalledWith(notes[0])

    fireEvent.click(screen.getByRole('button', { name: 'Next month' }))
    expect(screen.getByRole('heading', { name: 'November 2026' })).toBeInTheDocument()
  })

  it('scales Dashboard totals and bars between 0 notes and 10 notes', () => {
    const { rerender } = render(<DashboardContent notes={[]} maps={[]} />)
    expect(screen.getByText('0 days')).toBeInTheDocument()

    const now = Date.now()
    const tenNotes: Note[] = Array.from({ length: 10 }, (_, index) => ({
      id: `note-${index}`,
      updatedAt: now,
      title: `Note ${index}`,
      category: 'PERSONAL',
      date: 'Today',
      color: 'mint',
      excerpt: 'Body',
      body: 'Body',
    }))

    rerender(<DashboardContent notes={tenNotes} maps={[]} />)
    expect(screen.getByText('10')).toBeInTheDocument()
    expect(screen.getByText('1 day')).toBeInTheDocument()
  })

  it('persists Settings updates through PATCH /api/settings', async () => {
    let serverSettings: WorkspaceSettings = {
      workspaceId: WORKSPACE_ID,
      displayName: 'Alex Morgan',
      email: 'alex@example.com',
      appearance: 'light',
      defaultNoteView: 'comfortable',
      dailyReminder: false,
      updatedAt: '2026-12-02T10:00:00.000Z',
    }

    const patchSpy = vi.fn(async ({ json }: { json: Partial<WorkspaceSettings> }) => {
      serverSettings = { ...serverSettings, ...json, updatedAt: new Date().toISOString() }
      return new Response(JSON.stringify({ settings: serverSettings }), { status: 200 })
    })

    const client = {
      api: {
        notes: {
          $get: vi.fn(async () => new Response(JSON.stringify({ notes: [], folders: [] }), { status: 200 })),
        },
        maps: {
          $get: vi.fn(async () => new Response(JSON.stringify({ maps: [] }), { status: 200 })),
        },
        dashboard: {
          $get: vi.fn(
            async () =>
              new Response(
                JSON.stringify({
                  stats: {
                    notesCaptured: 0,
                    notesThisMonth: 0,
                    ideasConnected: 0,
                    mindMapCount: 0,
                    focusStreakDays: 0,
                    weeklyActivity: [
                      { label: 'M', date: '2026-11-30', count: 0, heightPct: 0 },
                      { label: 'T', date: '2026-12-01', count: 0, heightPct: 0 },
                      { label: 'W', date: '2026-12-02', count: 0, heightPct: 0 },
                      { label: 'T', date: '2026-12-03', count: 0, heightPct: 0 },
                      { label: 'F', date: '2026-12-04', count: 0, heightPct: 0 },
                      { label: 'S', date: '2026-12-05', count: 0, heightPct: 0 },
                      { label: 'S', date: '2026-12-06', count: 0, heightPct: 0 },
                    ],
                  },
                  folders: [],
                  calendarDays: [],
                }),
                { status: 200 },
              ),
          ),
        },
        settings: {
          $get: vi.fn(
            async () => new Response(JSON.stringify({ settings: serverSettings }), { status: 200 }),
          ),
          $patch: patchSpy,
        },
      },
    } as unknown as ApiClient

    render(
      <AppProviders publishableKey="" apiClient={client}>
        <App />
      </AppProviders>,
    )

    fireEvent.click(screen.getByRole('button', { name: /Settings/ }))

    await waitFor(() => {
      expect(screen.getByLabelText('Appearance')).toHaveValue('light')
    })

    fireEvent.change(screen.getByLabelText('Appearance'), { target: { value: 'dark' } })
    fireEvent.click(screen.getByRole('button', { name: 'Daily reminder' }))

    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledTimes(2)
      expect(serverSettings.appearance).toBe('dark')
      expect(serverSettings.dailyReminder).toBe(true)
    })
  })

  it('updates standalone SettingsContent locally when unauthenticated', () => {
    render(<SettingsContent />)
    const toggle = screen.getByRole('button', { name: 'Daily reminder' })
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
  })

  it('persists LibraryContent, CalendarContent, and SettingsContent UI state in sessionStorage across refresh', () => {
    const libraryFirst = render(
      <LibraryContent
        notes={[
          {
            id: 'n1',
            updatedAt: 1,
            title: 'Beta',
            category: 'PERSONAL',
            date: 'Today',
            color: 'lavender',
            excerpt: 'B',
            body: 'B',
          },
          {
            id: 'n2',
            updatedAt: 2,
            title: 'Alpha',
            category: 'WORKSPACE',
            date: 'Today',
            color: 'peach',
            excerpt: 'A',
            body: 'A',
          },
        ]}
        maps={[]}
        query=""
        canManage
        filter="all"
        setFilter={vi.fn()}
        onDelete={vi.fn()}
        onShare={vi.fn()}
        onEdit={vi.fn()}
        onOpenMap={vi.fn()}
      />,
    )
    fireEvent.change(screen.getByLabelText('Sort notes'), { target: { value: 'asc' } })
    fireEvent.click(screen.getByRole('button', { name: /Workspace 1 notes/i }))
    libraryFirst.unmount()

    const librarySecond = render(
      <LibraryContent
        notes={[
          {
            id: 'n1',
            updatedAt: 1,
            title: 'Beta',
            category: 'PERSONAL',
            date: 'Today',
            color: 'lavender',
            excerpt: 'B',
            body: 'B',
          },
          {
            id: 'n2',
            updatedAt: 2,
            title: 'Alpha',
            category: 'WORKSPACE',
            date: 'Today',
            color: 'peach',
            excerpt: 'A',
            body: 'A',
          },
        ]}
        maps={[]}
        query=""
        canManage
        filter="all"
        setFilter={vi.fn()}
        onDelete={vi.fn()}
        onShare={vi.fn()}
        onEdit={vi.fn()}
        onOpenMap={vi.fn()}
      />,
    )
    expect(screen.getByLabelText('Sort notes')).toHaveValue('asc')
    expect(screen.getByRole('heading', { name: 'Workspace notes' })).toBeInTheDocument()
    librarySecond.unmount()

    const calFirst = render(<CalendarContent notes={[]} />)
    const initialHeading = screen.getByRole('heading', { level: 2 }).textContent
    fireEvent.click(screen.getByRole('button', { name: 'Next month' }))
    const nextHeading = screen.getByRole('heading', { level: 2 }).textContent
    expect(nextHeading).not.toBe(initialHeading)
    calFirst.unmount()

    const calSecond = render(<CalendarContent notes={[]} />)
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(nextHeading!)
    calSecond.unmount()

    const calExplicit = render(<CalendarContent notes={[]} initialYearMonth="2026-10" />)
    expect(screen.getByRole('heading', { name: 'October 2026' })).toBeInTheDocument()
    calExplicit.unmount()

    const settingsFirst = render(<SettingsContent />)
    fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Unsaved Name' } })
    fireEvent.click(screen.getByRole('button', { name: 'Daily reminder' }))
    settingsFirst.unmount()

    render(<SettingsContent />)
    expect(screen.getByLabelText('Your name')).toHaveValue('Unsaved Name')
    expect(screen.getByRole('button', { name: 'Daily reminder' })).toHaveAttribute('aria-pressed', 'true')
  })
})
