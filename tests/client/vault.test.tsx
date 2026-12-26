import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../../src/App'
import { useUiStore } from '../../src/client/store/uiStore'

describe('VaultView settings and VaultAuthGate', () => {
  beforeEach(() => {
    sessionStorage.clear()
    useUiStore.getState().resetUi()
  })

  it('updates auto-lock timer, privacy toggles, and verifies recovery phrase', () => {
    useUiStore.getState().navigate('Vault')
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Vault & Encryption' })).toBeInTheDocument()

    const oneHour = screen.getByRole('button', { name: '1 hour' })
    fireEvent.click(oneHour)
    expect(oneHour).toHaveAttribute('aria-pressed', 'true')

    const hideTitles = screen.getByLabelText(/Hide encrypted titles in sidebar/i)
    fireEvent.click(hideTitles)
    expect(hideTitles).toBeChecked()

    fireEvent.click(screen.getByRole('button', { name: /Verify recovery phrase/i }))
    expect(screen.getByRole('button', { name: /Recovery phrase verified/i })).toBeInTheDocument()
  })

  it('locks the vault from the header and unlocks via VaultAuthGate', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: /Lock vault/i }))
    expect(screen.getByRole('heading', { name: 'Vault locked' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: /Sign in/i }))
    expect(screen.getByRole('heading', { name: 'Sign in to your studio' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: /Unlock/i }))
    fireEvent.click(screen.getByRole('button', { name: /Unlock vault/i }))
    expect(screen.getByRole('heading', { name: 'Welcome back to Khataa' })).toBeInTheDocument()
  })

  it('purges local key cache with confirmation and locks the vault', () => {
    useUiStore.getState().navigate('Vault')
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'Purge keys' }))
    fireEvent.click(screen.getByRole('button', { name: 'Confirm purge' }))
    expect(screen.getByRole('heading', { name: 'Vault locked' })).toBeInTheDocument()
  })
})
