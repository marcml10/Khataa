import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@excalidraw/excalidraw', () => ({
  Excalidraw: () => <div data-testid="excalidraw-mock">Canvas</div>,
  exportToBlob: vi.fn(async () => new Blob(['png'], { type: 'image/png' })),
  getNonDeletedElements: (elements: unknown[]) => elements,
}))

import App from '../../src/App'
import { useUiStore } from '../../src/client/store/uiStore'

describe('MindmapsView 3-pane workspace', () => {
  beforeEach(() => {
    sessionStorage.clear()
    useUiStore.getState().resetUi()
  })

  it('renders grouped left rail, Excalidraw canvas, and node inspector', async () => {
    useUiStore.getState().navigate('Mindmaps')
    render(<App />)

    await waitFor(() => {
      expect(screen.getByTestId('excalidraw-mock')).toBeInTheDocument()
    })

    expect(screen.getByText('Standalone Excalidraw')).toBeInTheDocument()
    expect(screen.getByText('Synced from Notes')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Node inspector' })).toBeInTheDocument()
    expect(screen.getByLabelText('Title')).toHaveValue('Thesis Concept Map')
  })

  it('creates, edits title via inspector, and switches to synced map linked note', async () => {
    useUiStore.getState().navigate('Mindmaps')
    render(<App />)

    await waitFor(() => {
      expect(screen.getByTestId('excalidraw-mock')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: /New map/i }))
    const titleInput = screen.getByLabelText('Title')
    fireEvent.change(titleInput, { target: { value: 'Architecture Sketch' } })
    expect(screen.getByRole('heading', { name: 'Architecture Sketch' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Spatial Memory & Retrieval/i }))
    fireEvent.click(screen.getByRole('button', { name: /Open linked note/i }))
    expect(useUiStore.getState().activePage).toBe('Notes')
  })
})
