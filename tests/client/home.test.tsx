import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../../src/App'
import { useUiStore } from '../../src/client/store/uiStore'

describe('HomeView redesign', () => {
  beforeEach(() => {
    sessionStorage.clear()
    useUiStore.getState().resetUi()
  })

  it('renders hero, 3 workspace module cards, recent notes, and private vault card', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Welcome back to Khataa' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Notes & Auto-Maps' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Excalidraw Mindmaps' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Encrypted Journal' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Recent notes' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Private vault' })).toBeInTheDocument()
  })

  it('navigates to Notes, Mindmaps, Journal, and Vault from Home actions', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: /Open Mindmaps/i }))
    expect(useUiStore.getState().activePage).toBe('Mindmaps')

    fireEvent.click(screen.getByRole('button', { name: 'Home' }))
    fireEvent.click(screen.getByRole('button', { name: /Open Journal/i }))
    expect(useUiStore.getState().activePage).toBe('Journal')

    fireEvent.click(screen.getByRole('button', { name: 'Home' }))
    fireEvent.click(screen.getByRole('button', { name: /Vault settings/i }))
    expect(useUiStore.getState().activePage).toBe('Vault')
  })

  it('creates a note from the hero CTA and navigates to Notes', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /Write a note/i }))
    expect(useUiStore.getState().activePage).toBe('Notes')
    expect(useUiStore.getState().activeNoteId).toMatch(/^note-/)
  })
})
