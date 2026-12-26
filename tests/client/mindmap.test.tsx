import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import MapPreview from '../../src/pages/components/MapPreview'
import type { MindMap as UiMindMap } from '../../src/pages/types'

describe('Excalidraw mind map preview', () => {
  it('renders saved Excalidraw thumbnail and opens map on click', () => {
    const onOpen = vi.fn()
    const mindMap: UiMindMap = {
      id: 'map-1',
      title: 'System sketch',
      updatedAt: 100,
      elements: [],
      appState: {},
      files: {},
      thumbnail: 'data:image/png;base64,ZmFrZQ==',
    }

    render(<MapPreview mindMap={mindMap} onOpen={onOpen} />)
    const button = screen.getByRole('button', { name: 'Open mind map System sketch' })
    expect(screen.getByAltText('System sketch')).toBeInTheDocument()

    fireEvent.click(button)
    expect(onOpen).toHaveBeenCalledWith(mindMap)
  })
})
