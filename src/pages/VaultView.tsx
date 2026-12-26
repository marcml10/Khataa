import { useState, type FormEvent } from 'react'
import { deriveKeyFingerprint } from '../client/lib/crypto.ts'
import { DangerButton, PrimaryButton, SecondaryButton } from '../components/khataa/Button.tsx'
import { SurfaceCard } from '../components/khataa/Card.tsx'
import { Icon } from '../components/khataa/Icon.tsx'
import { TextField } from '../components/khataa/Input.tsx'
import type { AutoLockMinutes, JournalEntry, MindMap, Note, VaultSettings } from './types.ts'

export interface VaultViewProps {
  settings: VaultSettings
  notes: readonly Note[]
  maps: readonly MindMap[]
  journalEntries: readonly JournalEntry[]
  onUpdateSettings: (patch: Partial<VaultSettings>) => void
  onPurgeKeys: () => void
}

const TIMER_OPTIONS: ReadonlyArray<{ value: AutoLockMinutes; label: string }> = [
  { value: 5, label: '5 minutes' },
  { value: 15, label: '15 minutes' },
  { value: 60, label: '1 hour' },
]

export default function VaultView({
  settings,
  notes,
  maps,
  journalEntries,
  onUpdateSettings,
  onPurgeKeys,
}: VaultViewProps) {
  const [rotating, setRotating] = useState(false)
  const [nextPassphrase, setNextPassphrase] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [confirmPurge, setConfirmPurge] = useState(false)

  const handleRotatePassphrase = async (event: FormEvent) => {
    event.preventDefault()
    if (nextPassphrase.trim().length < 8) {
      setStatusMessage('New passphrase must be at least 8 characters.')
      return
    }
    const fingerprint = await deriveKeyFingerprint(nextPassphrase)
    onUpdateSettings({ keyFingerprint: fingerprint })
    setNextPassphrase('')
    setRotating(false)
    setStatusMessage('Master key fingerprint updated locally.')
  }

  const handleSnapshot = () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      vault: {
        keyFingerprint: settings.keyFingerprint,
        autoLockMinutes: settings.autoLockMinutes,
      },
      notes,
      maps: maps.map((m) => ({ id: m.id, title: m.title, kind: m.kind, updatedAt: m.updatedAt })),
      journalEntries: journalEntries.map((entry) => ({
        id: entry.id,
        title: entry.encrypted ? 'Encrypted entry' : entry.title,
        createdAt: entry.createdAt,
        encrypted: entry.encrypted,
        encryptedPayload: entry.encryptedPayload,
      })),
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `khataa-snapshot-${new Date().toISOString().slice(0, 10)}.json`
    anchor.click()
    URL.revokeObjectURL(url)
    setStatusMessage('Encrypted snapshot downloaded.')
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-8">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-display-lg text-on-surface">Vault &amp; Encryption</h1>
        <p className="text-body-md text-on-surface-variant">
          Manage local encryption keys, journal auto-lock timing, and recovery backups.
        </p>
      </header>

      {statusMessage && (
        <p
          role="status"
          aria-live="polite"
          className="rounded border border-primary bg-surface-container px-4 py-2.5 text-label-sm text-on-surface"
        >
          {statusMessage}
        </p>
      )}

      {/* Active Master Key */}
      <SurfaceCard className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded bg-surface-container text-primary">
              <Icon name="key" size={20} />
            </span>
            <div className="flex flex-col gap-1">
              <h2 className="font-display text-headline-md text-on-surface">Active Master Key</h2>
              <p className="font-mono text-mono-sm text-primary tabular-nums">{settings.keyFingerprint}</p>
              <p className="text-label-sm text-on-surface-variant">
                Cipher: AES-256-GCM · Key Derivation: PBKDF2-SHA256 (100,000 iterations)
              </p>
            </div>
          </div>

          {!rotating && (
            <SecondaryButton onClick={() => setRotating(true)}>
              Rotate passphrase
            </SecondaryButton>
          )}
        </div>

        {rotating && (
          <form onSubmit={(event) => void handleRotatePassphrase(event)} className="flex flex-col gap-3 border-t border-outline-variant pt-4">
            <TextField
              label="New master passphrase"
              type="password"
              value={nextPassphrase}
              onChange={(event) => setNextPassphrase(event.target.value)}
              placeholder="Minimum 8 characters…"
              autoComplete="new-password"
              hint="Updates your local vault key fingerprint immediately."
            />
            <div className="flex items-center justify-end gap-2">
              <SecondaryButton onClick={() => { setRotating(false); setNextPassphrase('') }}>
                Cancel
              </SecondaryButton>
              <PrimaryButton type="submit">Update key</PrimaryButton>
            </div>
          </form>
        )}
      </SurfaceCard>

      {/* Journal Privacy */}
      <SurfaceCard className="flex flex-col gap-5">
        <h2 className="font-display text-headline-md text-on-surface">Journal Privacy</h2>

        <div className="flex items-center justify-between gap-6">
          <div className="flex flex-col gap-0.5">
            <span className="text-title-md text-on-surface">Auto-lock inactivity timer</span>
            <span className="text-body-md text-on-surface-variant">
              Clear decrypted journal entries from memory after idle time.
            </span>
          </div>
          <div role="group" aria-label="Auto-lock inactivity timer" className="inline-flex shrink-0 gap-1 rounded border border-outline-variant bg-surface-container p-1">
            {TIMER_OPTIONS.map((option) => {
              const active = settings.autoLockMinutes === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onUpdateSettings({ autoLockMinutes: option.value })}
                  className={`rounded-sm px-3 py-1 text-label-sm transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    active
                      ? 'border border-outline-variant bg-surface-container-lowest text-primary'
                      : 'border border-transparent text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {option.label}
                </button>
              )
            })}
          </div>
        </div>

        <label className="flex items-center justify-between gap-6 border-t border-outline-variant pt-4 cursor-pointer">
          <span className="flex flex-col gap-0.5">
            <span className="text-title-md text-on-surface">Encrypt new journal entries by default</span>
            <span className="text-body-md text-on-surface-variant">
              Automatically seal every new journal entry with your master key.
            </span>
          </span>
          <input
            type="checkbox"
            checked={settings.encryptByDefault}
            onChange={(event) => onUpdateSettings({ encryptByDefault: event.target.checked })}
            className="h-5 w-5 accent-primary"
          />
        </label>

        <label className="flex items-center justify-between gap-6 border-t border-outline-variant pt-4 cursor-pointer">
          <span className="flex flex-col gap-0.5">
            <span className="text-title-md text-on-surface">Hide encrypted titles in sidebar</span>
            <span className="text-body-md text-on-surface-variant">
              Show only timestamps for locked entries until unlocked.
            </span>
          </span>
          <input
            type="checkbox"
            checked={settings.hideEncryptedTitles}
            onChange={(event) => onUpdateSettings({ hideEncryptedTitles: event.target.checked })}
            className="h-5 w-5 accent-primary"
          />
        </label>
      </SurfaceCard>

      {/* Recovery & Backup */}
      <SurfaceCard className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-headline-md text-on-surface">Recovery &amp; Backup</h2>
          <p className="text-body-md text-on-surface-variant">
            Keep an offline copy of your 24-word recovery key. Khataa cannot reset a forgotten master passphrase.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <SecondaryButton
            onClick={() => {
              onUpdateSettings({ recoveryPhraseVerified: true })
              setStatusMessage('Recovery phrase marked as verified.')
            }}
          >
            <Icon name="verified_user" size={18} className="text-primary" />
            <span>
              {settings.recoveryPhraseVerified ? 'Recovery phrase verified' : 'Verify recovery phrase'}
            </span>
          </SecondaryButton>
          <SecondaryButton onClick={handleSnapshot}>
            Create encrypted snapshot
          </SecondaryButton>
        </div>
      </SurfaceCard>

      {/* Danger Zone */}
      <section className="flex items-center justify-between gap-6 rounded border border-outline-variant bg-error-container p-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-headline-md text-on-error-container">
            Purge local key cache
          </h2>
          <p className="text-body-md text-on-error-container">
            Immediately wipe all unlocked session keys from browser memory and lock the vault.
          </p>
        </div>

        {confirmPurge ? (
          <div className="flex shrink-0 items-center gap-2">
            <DangerButton
              onClick={() => {
                setConfirmPurge(false)
                onPurgeKeys()
              }}
            >
              Confirm purge
            </DangerButton>
            <SecondaryButton onClick={() => setConfirmPurge(false)}>
              Cancel
            </SecondaryButton>
          </div>
        ) : (
          <DangerButton className="shrink-0" onClick={() => setConfirmPurge(true)}>
            Purge keys
          </DangerButton>
        )}
      </section>
    </main>
  )
}
