import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import PlateNoteEditor from '../../src/pages/components/PlateNoteEditor'

describe('PlateNoteEditor (Markdown roundtrip and DESIGN.md toolbar)', () => {
  it('deserializes Markdown headings, marks, quotes, lists, checklists, and links', () => {
    const md = [
      '# Spatial Recall',
      '',
      '**Bold** and *italic* and ~~gone~~ with `code` and [docs](https://example.com)',
      '',
      '> Visual neighborhoods boost retrieval.',
      '',
      '- First bullet',
      '- [x] Checked item',
      '',
      '1. Ordered item',
    ].join('\n')

    render(
      <PlateNoteEditor
        sessionKey="note-1"
        initialValue={md}
        ariaLabel="Note body"
        onChange={vi.fn()}
      />,
    )

    expect(screen.getByRole('textbox', { name: 'Note body' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Spatial Recall' })).toBeInTheDocument()
    expect(screen.getByText('Bold')).toBeInTheDocument()
    expect(screen.getByText('italic')).toBeInTheDocument()
    expect(screen.getByText('gone')).toBeInTheDocument()
    expect(screen.getByText('code')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'docs' })).toHaveAttribute('href', 'https://example.com')
    expect(screen.getByText('Visual neighborhoods boost retrieval.')).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Toggle checklist item' })).toBeChecked()
  })

  it('renders full formatting toolbar, alerts, status messages, and toggles checklist item', async () => {
    const onChange = vi.fn()
    render(
      <PlateNoteEditor
        sessionKey="note-2"
        initialValue="- [ ] Write essay"
        ariaLabel="Note body"
        tooLarge
        message="Saved locally"
        onChange={onChange}
      />,
    )

    expect(screen.getByRole('toolbar', { name: 'Note formatting' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('100,000 character limit')
    expect(screen.getByRole('status')).toHaveTextContent('Saved locally')

    const checkbox = screen.getByRole('checkbox', { name: 'Toggle checklist item' })
    expect(checkbox).not.toBeChecked()
    fireEvent.click(checkbox)
    await waitFor(() => {
      expect(onChange).toHaveBeenCalled()
    })
    expect(String(onChange.mock.calls.at(-1)?.[0])).toContain('[x] Write essay')
    expect(checkbox).toBeChecked()
  })

  it('renders inline link bar when clicking Link toolbar button', () => {
    render(
      <PlateNoteEditor
        sessionKey="note-3"
        initialValue="Hello world"
        onChange={vi.fn()}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Link' }))
    expect(screen.getByLabelText('Link URL')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByLabelText('Link URL')).not.toBeInTheDocument()
  })
})
