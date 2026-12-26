import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import PlateNoteEditor from '../../src/pages/components/PlateNoteEditor'

describe('PlateNoteEditor (@plate/editor-ai)', () => {
  it('mounts the full @plate/editor-ai editor with deserialized Markdown content', () => {
    const md = [
      '# Spatial Recall',
      '',
      '**Bold** and *italic* and [docs](https://example.com)',
      '',
      '> Visual neighborhoods boost retrieval.',
      '',
      '- First bullet',
    ].join('\n')

    render(
      <TooltipProvider>
        <PlateNoteEditor
          sessionKey="note-1"
          initialValue={md}
          ariaLabel="Note body"
          onChange={vi.fn()}
        />
      </TooltipProvider>,
    )

    expect(screen.getByRole('textbox', { name: 'Note body' })).toBeInTheDocument()
    expect(screen.getByText('Spatial Recall')).toBeInTheDocument()
    expect(screen.getByText('Bold')).toBeInTheDocument()
    expect(screen.getByText('italic')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'docs' })).toHaveAttribute('href', 'https://example.com/')
    expect(screen.getByText('Visual neighborhoods boost retrieval.')).toBeInTheDocument()
  })

  it('renders alerts and status messages', () => {
    render(
      <TooltipProvider>
        <PlateNoteEditor
          sessionKey="note-2"
          initialValue="Hello"
          ariaLabel="Note body"
          tooLarge
          message="Saved locally"
          onChange={vi.fn()}
        />
      </TooltipProvider>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('100,000 character limit')
    expect(screen.getByRole('status')).toHaveTextContent('Saved locally')
  })
})
