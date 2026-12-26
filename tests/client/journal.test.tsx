import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../../src/App'
import { decryptText, encryptText } from '../../src/client/lib/crypto'
import { useUiStore } from '../../src/client/store/uiStore'

describe('Encrypted Journal and client-side Web Crypto', () => {
  beforeEach(() => {
    sessionStorage.clear()
    useUiStore.getState().resetUi()
  })

  it('encrypts and decrypts text roundtrip and rejects wrong passphrase', async () => {
    const blob = await encryptText('Top secret thought', 'correct-horse-battery')
    expect(blob.algorithm).toBe('AES-256-GCM')
    expect(blob.ciphertext).not.toContain('Top secret')

    await expect(decryptText(blob, 'wrong-passphrase')).rejects.toThrow()
    expect(await decryptText(blob, 'correct-horse-battery')).toBe('Top secret thought')
  })

  it('seals an unlocked entry in memory and unlocks it again with the passphrase', async () => {
    useUiStore.getState().navigate('Journal')
    render(<App />)

    expect(screen.getByLabelText('Journal entry title')).toHaveValue('Evening Reflection — Dec 25')

    fireEvent.click(screen.getByRole('button', { name: /Encrypt entry/i }))
    fireEvent.change(screen.getByPlaceholderText('Enter passphrase…'), {
      target: { value: 'vault-secret-123' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Encrypt & lock/i }))

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Decrypt & open entry/i })).toBeInTheDocument()
    })

    // Wrong passphrase shows inline alert
    fireEvent.change(screen.getByPlaceholderText('Enter master passphrase…'), {
      target: { value: 'wrong-key' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Decrypt & open entry/i }))
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Incorrect passphrase/i)
    })

    // Correct passphrase restores plaintext
    fireEvent.change(screen.getByPlaceholderText('Enter master passphrase…'), {
      target: { value: 'vault-secret-123' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Decrypt & open entry/i }))
    await waitFor(() => {
      expect(screen.getByLabelText('Journal entry title')).toHaveValue('Evening Reflection — Dec 25')
    })
  })
})
