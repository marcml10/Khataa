import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/App'
import CommandPalette from '../../src/client/features/search/CommandPalette'
import { useUiStore } from '../../src/client/store/uiStore'
import { deriveAutoMapFromNote } from '../../src/shared/note-to-map'

describe('NotesView workspace and auto-map generator', () => {
  beforeEach(() => {
    sessionStorage.clear()
    useUiStore.getState().resetUi()
  })

  it('derives deterministic graph nodes and edges from Markdown headings and bullets', () => {
    const graph = deriveAutoMapFromNote(
      'Research Plan',
      '# Title\n\n## Core Ideas\n- Idea one\n- Idea two\n\n> A key quote',
    )
    expect(graph.nodes[0]?.label).toBe('Research Plan')
    expect(graph.nodes[0]?.kind).toBe('root')
    expect(graph.nodes.some((n) => n.label === 'Core Ideas' && n.kind === 'section')).toBe(true)
    expect(graph.nodes.some((n) => n.label === 'Idea one' && n.kind === 'bullet')).toBe(true)
    expect(graph.nodes.some((n) => n.label === 'A key quote' && n.kind === 'quote')).toBe(true)
    expect(graph.edges.length).toBeGreaterThanOrEqual(4)
  })

  it('filters notes by tag and switches between Note and Excalidraw Map tabs', () => {
    useUiStore.getState().navigate('Notes')
    render(<App />)

    expect(screen.getByLabelText('Note title')).toHaveValue('Spatial Memory & Retrieval')

    fireEvent.click(screen.getByRole('button', { name: 'Acoustics' }))
    expect(screen.getByLabelText('Note title')).toHaveValue('Architectural Acoustics Notes')

    fireEvent.click(screen.getByRole('tab', { name: /Excalidraw Map/i }))
    expect(screen.getByRole('heading', { name: 'Auto-generated Excalidraw preview' })).toBeInTheDocument()
  })

  it('creates and deletes a note with inline confirmation', () => {
    useUiStore.getState().navigate('Notes')
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: /New note/i }))
    const titleInput = screen.getByLabelText('Note title')
    fireEvent.change(titleInput, { target: { value: 'Draft thesis note' } })
    expect(titleInput).toHaveValue('Draft thesis note')

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    fireEvent.click(screen.getByRole('button', { name: 'Confirm delete' }))
    expect(screen.queryByDisplayValue('Draft thesis note')).not.toBeInTheDocument()
  })

  it('searches notes in CommandPalette and opens selection', () => {
    const onSelect = vi.fn()
    useUiStore.getState().setCmdKOpen(true)
    render(
      <CommandPalette
        notes={[
          {
            id: 'n1',
            updatedAt: 1,
            title: 'Target Kyoto note',
            category: 'READING',
            date: '2026-12-15',
            color: 'tertiary',
            tags: ['fieldwork'],
            excerpt: 'Gravel acoustics',
            body: 'Gravel acoustics',
          },
        ]}
        onSelectNote={onSelect}
      />,
    )
    const input = screen.getByLabelText('Command palette search')
    fireEvent.change(input, { target: { value: 'fieldwork' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onSelect).toHaveBeenCalledTimes(1)
  })
})
