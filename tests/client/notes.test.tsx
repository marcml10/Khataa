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
import CommandPalette from '../../src/client/features/search/CommandPalette'
import { useUiStore } from '../../src/client/store/uiStore'

describe('notes CRUD, folder filtering, and Cmd+K search', () => {
  beforeEach(() => {
    sessionStorage.clear()
    useUiStore.getState().resetUi()
  })

  it('creates and edits notes locally', async () => {
    render(<App />)

    expect(screen.getByText('A quieter kind of productivity')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /New note/i }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Personal/i }))
    const titleInput = screen.getByLabelText('Note title')
    expect(titleInput).toHaveFocus()

    fireEvent.change(titleInput, { target: { value: 'Winter roadmap' } })
    expect(screen.getByLabelText('Note body')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Bold' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save note' }))

    await waitFor(() => {
      expect(screen.getByText('Winter roadmap')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('article', { name: 'Edit Winter roadmap' }))
    fireEvent.change(screen.getByLabelText('Note title'), {
      target: { value: 'Winter roadmap v2' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save note' }))

    await waitFor(() => {
      expect(screen.getByText('Winter roadmap v2')).toBeInTheDocument()
    })
  })

  it('filters Library notes by folder card and filter pills', () => {
    render(<App />)

    expect(screen.getByText('A quieter kind of productivity')).toBeInTheDocument()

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
    const first = render(<App />)

    fireEvent.click(screen.getByRole('button', { name: /New note/i }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    first.unmount()

    const second = render(<App />)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Workspace/i }))
    fireEvent.change(screen.getByLabelText('Note title'), { target: { value: 'Survived reload' } })
    fireEvent.change(screen.getByLabelText('Schedule note'), { target: { value: '2026-12-10' } })
    fireEvent.click(screen.getByRole('button', { name: 'Toggle editor dark mode' }))
    second.unmount()

    const third = render(<App />)
    expect(screen.getByLabelText('Note title')).toHaveValue('Survived reload')
    expect(screen.getByLabelText('Schedule note')).toHaveValue('2026-12-10')
    expect(screen.getByRole('button', { name: 'Toggle editor dark mode' })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'Save note' }))
    await waitFor(() => {
      expect(screen.getByText('Survived reload')).toBeInTheDocument()
    })
    expect(sessionStorage.getItem('khataa:note-composer-session:v1')).toBeNull()
    third.unmount()

    const fourth = render(<App />)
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

    const first = render(<App />)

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
    render(<App />)

    await waitFor(() => {
      expect(useUiStore.getState().editingMapId).toBeNull()
    })
  })
})
