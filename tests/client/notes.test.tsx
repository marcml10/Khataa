import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@excalidraw/excalidraw', () => ({
  Excalidraw: ({
    initialData,
    onChange,
  }: {
    initialData?: { appState?: { collaborators?: unknown } }
    onChange?: (
      elements: Array<{ id: string; type: string; isDeleted: boolean }>,
      appState: Record<string, unknown>,
      files: Record<string, unknown>,
    ) => void
  }) => (
    <div
      data-testid="excalidraw-mock"
      data-has-collaborators={String(Boolean(initialData?.appState?.collaborators))}
    >
      <button
        type="button"
        onClick={() =>
          onChange?.(
            [{ id: 'el-1', type: 'rectangle', isDeleted: false }],
            { viewBackgroundColor: '#ffffff', collaborators: new Map([['u1', { username: 'Alex' }]]) },
            {},
          )
        }
      >
        Simulate draw
      </button>
    </div>
  ),
  exportToBlob: vi.fn(async () => new Blob(['png'], { type: 'image/png' })),
  getNonDeletedElements: (elements: unknown[]) => elements,
}))
import App from '../../src/App'
import type { ApiClient } from '../../src/client/api/client'
import CommandPalette from '../../src/client/features/search/CommandPalette'
import AppProviders from '../../src/client/providers/AppProviders'
import { useUiStore } from '../../src/client/store/uiStore'
import {
  FolderIdSchema,
  NoteIdSchema,
  WorkspaceIdSchema,
  type Folder,
  type Note as ServerNote,
} from '../../src/shared/contracts'
import { deriveExcerpt } from '../../src/shared/selectors'

const WORKSPACE_ID = WorkspaceIdSchema.parse('11111111-1111-4111-8111-111111111111')
const PERSONAL_FOLDER_ID = FolderIdSchema.parse('22222222-2222-4222-8222-222222222221')
const WORKSPACE_FOLDER_ID = FolderIdSchema.parse('22222222-2222-4222-8222-222222222222')

function createMockApiClient(seedNotes?: ServerNote[]) {
  const folders: Folder[] = [
    {
      id: PERSONAL_FOLDER_ID,
      workspaceId: WORKSPACE_ID,
      slug: 'personal',
      name: 'Personal',
      createdAt: '2026-12-02T09:00:00.000Z',
    },
    {
      id: WORKSPACE_FOLDER_ID,
      workspaceId: WORKSPACE_ID,
      slug: 'workspace',
      name: 'Workspace',
      createdAt: '2026-12-02T09:00:00.000Z',
    },
  ]

  let dbNotes: ServerNote[] = seedNotes ?? [
    {
      id: NoteIdSchema.parse('33333333-3333-4333-8333-333333333301'),
      workspaceId: WORKSPACE_ID,
      folderId: PERSONAL_FOLDER_ID,
      folderSlug: 'personal',
      title: 'A quieter kind of productivity',
      body: 'Make room for focused work.',
      excerpt: 'Make room for focused work.',
      color: 'lavender',
      scheduledFor: null,
      createdAt: '2026-12-02T09:00:00.000Z',
      updatedAt: '2026-12-02T09:00:00.000Z',
    },
    {
      id: NoteIdSchema.parse('33333333-3333-4333-8333-333333333302'),
      workspaceId: WORKSPACE_ID,
      folderId: WORKSPACE_FOLDER_ID,
      folderSlug: 'workspace',
      title: 'Ideas for the next chapter',
      body: 'Directions to explore.',
      excerpt: 'Directions to explore.',
      color: 'peach',
      scheduledFor: null,
      createdAt: '2026-12-02T08:00:00.000Z',
      updatedAt: '2026-12-02T08:00:00.000Z',
    },
  ]

  let seq = 10
  const postSpy = vi.fn(async ({ json }: { json: { folderId: string; title: string; body?: string; color?: 'lavender' | 'peach' | 'mint' } }) => {
    const folder = folders.find((item) => item.id === json.folderId) ?? folders[0]!
    const now = new Date().toISOString()
    const created: ServerNote = {
      id: NoteIdSchema.parse(`33333333-3333-4333-8333-3333333333${String(seq++).padStart(2, '0')}`),
      workspaceId: WORKSPACE_ID,
      folderId: folder.id,
      folderSlug: folder.slug,
      title: json.title,
      body: json.body ?? '',
      excerpt: deriveExcerpt(json.body ?? ''),
      color: json.color ?? 'mint',
      scheduledFor: null,
      createdAt: now,
      updatedAt: now,
    }
    dbNotes = [created, ...dbNotes]
    return new Response(JSON.stringify({ note: created }), { status: 201 })
  })

  const patchSpy = vi.fn(async ({ param, json }: { param: { id: string }; json: { title?: string; body?: string } }) => {
    let updated: ServerNote | undefined
    dbNotes = dbNotes.map((note) => {
      if (note.id !== param.id) return note
      const body = json.body ?? note.body
      updated = {
        ...note,
        title: json.title ?? note.title,
        body,
        excerpt: deriveExcerpt(body),
        updatedAt: new Date().toISOString(),
      }
      return updated
    })
    return new Response(JSON.stringify({ note: updated }), { status: updated ? 200 : 404 })
  })

  const deleteSpy = vi.fn(async ({ param }: { param: { id: string } }) => {
    dbNotes = dbNotes.filter((note) => note.id !== param.id)
    return new Response(JSON.stringify({ deleted: true, id: param.id }), { status: 200 })
  })

  const client = {
    api: {
      notes: Object.assign(
        {
          $get: vi.fn(async () => new Response(JSON.stringify({ notes: dbNotes, folders }), { status: 200 })),
          $post: postSpy,
        },
        {
          ':id': {
            $patch: patchSpy,
            $delete: deleteSpy,
          },
        },
      ),
      maps: {
        $get: vi.fn(async () => new Response(JSON.stringify({ maps: [] }), { status: 200 })),
        $put: vi.fn(async () => new Response(JSON.stringify({ map: null }), { status: 200 })),
      },
      dashboard: {
        $get: vi.fn(
          async () =>
            new Response(
              JSON.stringify({
                stats: {
                  notesCaptured: dbNotes.length,
                  notesThisMonth: dbNotes.length,
                  ideasConnected: 0,
                  mindMapCount: 0,
                  focusStreakDays: 1,
                  weeklyActivity: [
                    { label: 'M', date: '2026-11-30', count: 0, heightPct: 0 },
                    { label: 'T', date: '2026-12-01', count: 0, heightPct: 0 },
                    { label: 'W', date: '2026-12-02', count: 1, heightPct: 100 },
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
          async () =>
            new Response(
              JSON.stringify({
                settings: {
                  workspaceId: WORKSPACE_ID,
                  displayName: 'Alex Morgan',
                  email: 'alex@example.com',
                  appearance: 'light',
                  defaultNoteView: 'comfortable',
                  dailyReminder: false,
                  updatedAt: '2026-12-02T09:00:00.000Z',
                },
              }),
              { status: 200 },
            ),
        ),
        $patch: vi.fn(async () => new Response(JSON.stringify({ settings: null }), { status: 200 })),
      },
    },
  } as unknown as ApiClient

  return { client, postSpy, patchSpy, deleteSpy }
}

describe('PR-5 notes CRUD, folder filtering, and Cmd+K search', () => {
  beforeEach(() => {
    useUiStore.getState().resetUi()
  })

  it('creates and edits notes via TanStack Query with optimistic updates', async () => {
    const { client, postSpy, patchSpy } = createMockApiClient()

    render(
      <AppProviders publishableKey="" apiClient={client}>
        <App />
      </AppProviders>,
    )

    await waitFor(() => {
      expect(screen.getByText('A quieter kind of productivity')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: /New note/i }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Personal/i }))
    const titleInput = screen.getByLabelText('Note title')
    expect(titleInput).toHaveFocus()

    fireEvent.change(titleInput, { target: { value: 'Winter roadmap' } })
    expect(screen.getByLabelText('Note body')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Bold' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save note' }))

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledTimes(1)
      expect(postSpy.mock.calls[0]?.[0]?.json?.body).toBe('****')
      expect(screen.getByText('Winter roadmap')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('article', { name: 'Edit Winter roadmap' }))
    fireEvent.change(screen.getByLabelText('Note title'), {
      target: { value: 'Winter roadmap v2' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save note' }))

    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledTimes(1)
      expect(screen.getByText('Winter roadmap v2')).toBeInTheDocument()
    })
  })

  it('filters Library notes by folder card and filter pills', async () => {
    const { client } = createMockApiClient()

    render(
      <AppProviders publishableKey="" apiClient={client}>
        <App />
      </AppProviders>,
    )

    await waitFor(() => {
      expect(screen.getByText('A quieter kind of productivity')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: /Library/ }))
    expect(screen.getByText('Ideas for the next chapter')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Personal 1 notes/i }))
    expect(screen.getByText('A quieter kind of productivity')).toBeInTheDocument()
    expect(screen.queryByText('Ideas for the next chapter')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Mind maps/ }))
    expect(screen.getByRole('heading', { name: 'Mind maps' })).toBeInTheDocument()
    expect(screen.queryByText('A quieter kind of productivity')).not.toBeInTheDocument()
  })

  it('filters 200 notes in Cmd+K under 50 ms and opens the selected note', () => {
    const bulkNotes = Array.from({ length: 200 }, (_, index) => ({
      id: `note-${index}`,
      updatedAt: 200 - index,
      title: index === 142 ? 'Target autumn essay' : `Workspace draft ${index}`,
      category: 'PERSONAL',
      date: 'Today',
      color: 'mint',
      excerpt: 'Excerpt',
      body: 'Body content',
    }))
    const onSelectNote = vi.fn()

    useUiStore.getState().setCmdKOpen(true)
    render(<CommandPalette notes={bulkNotes} onSelectNote={onSelectNote} />)
    const input = screen.getByLabelText('Command palette search')
    const start = performance.now()
    fireEvent.change(input, { target: { value: 'Target autumn' } })
    const elapsedMs = performance.now() - start

    expect(elapsedMs).toBeLessThan(50)
    expect(screen.getByRole('option', { name: /Target autumn essay/i })).toBeInTheDocument()

    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onSelectNote).toHaveBeenCalledTimes(1)
    expect(onSelectNote.mock.calls[0]?.[0]?.title).toBe('Target autumn essay')
    expect(useUiStore.getState().cmdKOpen).toBe(false)
  })

  it('restores NoteComposer picker and writing sessions across simulated refresh and clears on discard or save', async () => {
    const first = render(
      <AppProviders publishableKey="">
        <App />
      </AppProviders>,
    )

    fireEvent.click(screen.getByRole('button', { name: /New note/i }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    first.unmount()

    const second = render(
      <AppProviders publishableKey="">
        <App />
      </AppProviders>,
    )
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Workspace/i }))
    fireEvent.change(screen.getByLabelText('Note title'), { target: { value: 'Survived reload' } })
    fireEvent.change(screen.getByLabelText('Schedule note'), { target: { value: '2026-12-10' } })
    fireEvent.click(screen.getByRole('button', { name: 'Toggle editor dark mode' }))
    second.unmount()

    const third = render(
      <AppProviders publishableKey="">
        <App />
      </AppProviders>,
    )
    expect(screen.getByLabelText('Note title')).toHaveValue('Survived reload')
    expect(screen.getByLabelText('Schedule note')).toHaveValue('2026-12-10')
    expect(screen.getByRole('button', { name: 'Toggle editor dark mode' })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'Save note' }))
    await waitFor(() => {
      expect(screen.getByText('Survived reload')).toBeInTheDocument()
    })
    expect(sessionStorage.getItem('khataa:note-composer-session:v1')).toBeNull()
    third.unmount()

    const fourth = render(
      <AppProviders publishableKey="">
        <App />
      </AppProviders>,
    )
    expect(screen.getByText('Survived reload')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /New note/i }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Personal/i }))
    expect(sessionStorage.getItem('khataa:note-composer-session:v1')).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '← Back' }))
    expect(sessionStorage.getItem('khataa:note-composer-session:v1')).toBeNull()
    fourth.unmount()
  })

  it('restores active mind map draft across simulated refresh, strips collaborators, and clears stale editingMapId', async () => {
    const collaborators = new Map([['user-1', { username: 'Alex' }]])
    useUiStore.getState().setEditingMapId('map-draft-1')
    sessionStorage.setItem(
      'khataa:map-draft:v1',
      JSON.stringify({
        isNew: true,
        mindMap: {
          id: 'map-draft-1',
          title: 'Draft architecture',
          updatedAt: 100,
          elements: [],
          appState: { viewBackgroundColor: '#ffffff', collaborators: Array.from(collaborators.entries()) },
          files: {},
        },
      }),
    )

    const { client } = createMockApiClient()
    const first = render(
      <AppProviders publishableKey="" apiClient={client}>
        <App />
      </AppProviders>,
    )

    await waitFor(() => {
      expect(screen.getByLabelText('Mind map title')).toHaveValue('Draft architecture')
    })

    expect(screen.getByTestId('excalidraw-mock')).toHaveAttribute('data-has-collaborators', 'false')
    fireEvent.click(screen.getByRole('button', { name: 'Simulate draw' }))
    fireEvent.change(screen.getByLabelText('Mind map title'), { target: { value: 'Draft architecture v2' } })
    window.dispatchEvent(new Event('pagehide'))

    const storedDraft = JSON.parse(sessionStorage.getItem('khataa:map-draft:v1')!) as {
      mindMap: { title: string; elements: unknown[]; appState: Record<string, unknown> }
    }
    expect(storedDraft.mindMap.title).toBe('Draft architecture v2')
    expect(storedDraft.mindMap.elements).toHaveLength(1)
    expect(storedDraft.mindMap.appState.collaborators).toBeUndefined()

    fireEvent.click(screen.getByRole('button', { name: '← Back' }))
    expect(sessionStorage.getItem('khataa:map-draft:v1')).toBeNull()
    expect(useUiStore.getState().editingMapId).toBeNull()
    first.unmount()

    useUiStore.getState().setEditingMapId('missing-map-id')
    render(
      <AppProviders publishableKey="" apiClient={client}>
        <App />
      </AppProviders>,
    )

    await waitFor(() => {
      expect(useUiStore.getState().editingMapId).toBeNull()
    })
  })
})
