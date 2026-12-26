import { ViewTransition, startTransition, useMemo, useState, type FormEvent } from 'react'
import { decryptText, encryptText } from '../client/lib/crypto.ts'
import { useUiStore } from '../client/store/uiStore.ts'
import { EncryptedBadge, UnlockedBadge } from '../components/ui/Badge.tsx'
import { DangerButton, EncryptButton, PrimaryButton, SecondaryButton } from '../components/ui/Button.tsx'
import { Icon } from '../components/ui/Icon.tsx'
import { SearchField } from '../components/ui/Input.tsx'
import type { JournalEntry, JournalFilter, Page, VaultSettings } from './types.ts'

export interface JournalViewProps {
  entries: readonly JournalEntry[]
  vaultSettings: VaultSettings
  onCreateEntry: () => void
  onUpdateEntry: (entry: JournalEntry) => void
  onDeleteEntry: (id: string) => void
  onNavigate: (page: Page) => void
}

const FILTER_OPTIONS: ReadonlyArray<{ value: JournalFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'encrypted', label: 'Encrypted' },
  { value: 'unlocked', label: 'Unlocked' },
]

export default function JournalView({
  entries,
  vaultSettings,
  onCreateEntry,
  onUpdateEntry,
  onDeleteEntry,
  onNavigate,
}: JournalViewProps) {
  const activeJournalId = useUiStore((state) => state.activeJournalId)
  const setActiveJournalId = useUiStore((state) => state.setActiveJournalId)
  const filter = useUiStore((state) => state.journalFilter)
  const setFilter = useUiStore((state) => state.setJournalFilter)

  const [railQuery, setRailQuery] = useState('')
  const [passphrase, setPassphrase] = useState('')
  const [showPassphrase, setShowPassphrase] = useState(false)
  const [lockMode, setLockMode] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  const filteredEntries = useMemo(() => {
    const q = railQuery.trim().toLowerCase()
    return entries.filter((entry) => {
      if (filter === 'encrypted' && !entry.encrypted) return false
      if (filter === 'unlocked' && entry.encrypted) return false
      if (!q) return true
      const titleVisible = !(vaultSettings.hideEncryptedTitles && entry.encrypted)
      return (
        (titleVisible && entry.title.toLowerCase().includes(q)) ||
        (!entry.encrypted && (entry.plainBody ?? '').toLowerCase().includes(q))
      )
    })
  }, [entries, filter, railQuery, vaultSettings.hideEncryptedTitles])

  const activeEntry =
    entries.find((entry) => entry.id === activeJournalId) ?? filteredEntries[0] ?? entries[0] ?? null

  const clearFeedback = () => {
    setError('')
    setPassphrase('')
    setLockMode(false)
    setConfirmDelete(false)
  }

  const handleDecrypt = async (event: FormEvent) => {
    event.preventDefault()
    if (!activeEntry?.encryptedPayload) return
    setBusy(true)
    setError('')
    try {
      const plainBody = await decryptText(activeEntry.encryptedPayload, passphrase)
      onUpdateEntry({
        ...activeEntry,
        encrypted: false,
        plainBody,
      })
      clearFeedback()
    } catch {
      setError('Incorrect passphrase. Verify your master passphrase and try again.')
    } finally {
      setBusy(false)
    }
  }

  const handleEncrypt = async (event: FormEvent) => {
    event.preventDefault()
    if (!activeEntry) return
    if (passphrase.trim().length < 4) {
      setError('Enter a passphrase of at least 4 characters to seal this entry.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const payload = await encryptText(activeEntry.plainBody ?? '', passphrase)
      onUpdateEntry({
        ...activeEntry,
        encrypted: true,
        encryptedPayload: payload,
        plainBody: undefined,
        updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' · '),
      })
      clearFeedback()
    } catch {
      setError('Unable to encrypt this entry in your browser.')
    } finally {
      setBusy(false)
    }
  }

  const shortFingerprint = vaultSettings.keyFingerprint.replace('SHA-256: ', '').slice(0, 11) + '…'

  return (
    <div className="flex min-h-0 flex-1">
      {/* Left rail (w-80) */}
      <aside className="flex w-80 shrink-0 flex-col gap-4 border-r border-outline-variant bg-surface-container-low p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-headline-md text-on-surface">Journal</h2>
          <PrimaryButton onClick={onCreateEntry} className="px-3 py-1.5 text-label-sm">
            <Icon name="add" size={16} />
            <span>New entry</span>
          </PrimaryButton>
        </div>

        <SearchField
          label="Filter journal entries"
          placeholder="Filter journal entries…"
          value={railQuery}
          onChange={(event) => setRailQuery(event.target.value)}
        />

        <div
          role="group"
          aria-label="Journal encryption filter"
          className="grid grid-cols-3 gap-1 rounded border border-outline-variant bg-surface-container p-1"
        >
          {FILTER_OPTIONS.map((option) => {
            const active = filter === option.value
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(option.value)}
                className={`rounded-sm px-2 py-1 text-label-sm transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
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

        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-0.5">
          {filteredEntries.map((entry) => {
            const selected = activeEntry?.id === entry.id
            const displayTitle =
              vaultSettings.hideEncryptedTitles && entry.encrypted ? 'Sealed journal entry' : entry.title
            return (
              <button
                key={entry.id}
                type="button"
                aria-current={selected ? 'true' : undefined}
                onClick={() => {
                  clearFeedback()
                  startTransition(() => setActiveJournalId(entry.id))
                }}
                className={`flex w-full flex-col gap-2 rounded border p-3 text-left transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${
                  selected
                    ? 'border-secondary bg-surface-container-lowest'
                    : 'border-outline-variant bg-surface-container-lowest/70 hover:bg-surface-container'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                    {entry.createdAt}
                  </span>
                  {entry.encrypted ? <EncryptedBadge /> : <UnlockedBadge />}
                </div>
                <span className="truncate text-title-md text-on-surface">{displayTitle}</span>
                {entry.encrypted ? (
                  <span className="font-mono text-mono-sm text-secondary">Cipher: AES-256-GCM</span>
                ) : (
                  <p className="line-clamp-2 text-label-sm text-on-surface-variant">
                    {entry.plainBody || 'No reflection written yet.'}
                  </p>
                )}
              </button>
            )
          })}
          {filteredEntries.length === 0 && (
            <p className="py-6 text-center text-body-md text-on-surface-variant">
              No journal entries match your filter.
            </p>
          )}
        </div>
      </aside>

      {/* Main journal stage */}
      <main className="flex min-w-0 flex-1 flex-col gap-6 overflow-y-auto bg-surface-container-lowest p-8">
        {activeEntry ? (
          <>
            {/* Encryption status bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-outline-variant pb-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary-container px-3 py-1 text-label-sm text-on-secondary-container">
                  <Icon name="enhanced_encryption" size={16} />
                  <span>Client-side encrypted · AES-256-GCM</span>
                </span>
                <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                  Key {shortFingerprint}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {!activeEntry.encrypted && !lockMode && (
                  <EncryptButton
                    className="px-3 py-1.5 text-label-sm"
                    onClick={() => {
                      setError('')
                      setLockMode(true)
                    }}
                  >
                    <Icon name="lock" size={16} />
                    <span>Encrypt entry</span>
                  </EncryptButton>
                )}
                {confirmDelete ? (
                  <>
                    <DangerButton
                      className="px-2.5 py-1.5 text-label-sm"
                      onClick={() => {
                        clearFeedback()
                        onDeleteEntry(activeEntry.id)
                      }}
                    >
                      Confirm delete
                    </DangerButton>
                    <SecondaryButton
                      className="px-2.5 py-1.5 text-label-sm"
                      onClick={() => setConfirmDelete(false)}
                    >
                      Cancel
                    </SecondaryButton>
                  </>
                ) : (
                  <SecondaryButton
                    className="px-3 py-1.5 text-label-sm text-error"
                    onClick={() => setConfirmDelete(true)}
                  >
                    Delete
                  </SecondaryButton>
                )}
              </div>
            </div>

            <ViewTransition key={`${activeEntry.id}-${activeEntry.encrypted}-${lockMode}`} enter="vt-panel-enter" default="none">
              {activeEntry.encrypted ? (
                <section
                  id="locked-panel"
                  className="mx-auto flex w-full max-w-prose flex-col gap-6 rounded border border-outline-variant bg-surface-container-low p-8"
                >
                  <div className="flex items-start gap-3">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded bg-secondary-container text-on-secondary-container">
                      <Icon name="lock" size={20} />
                    </span>
                    <div className="flex flex-col gap-1">
                      <h1 className="font-display text-headline-lg text-on-surface">
                        {vaultSettings.hideEncryptedTitles ? 'Sealed journal entry' : activeEntry.title}
                      </h1>
                      <p className="text-body-md text-on-surface-variant">
                        This journal entry is encrypted at rest. Enter your vault passphrase to decrypt its contents in memory.
                      </p>
                    </div>
                  </div>

                  <form onSubmit={(event) => void handleDecrypt(event)} className="flex flex-col gap-4">
                    <label className="flex flex-col gap-1">
                      <span className="text-label-sm text-on-surface">Master passphrase</span>
                      <div className="relative flex items-center">
                        <input
                          type={showPassphrase ? 'text' : 'password'}
                          value={passphrase}
                          onChange={(event) => setPassphrase(event.target.value)}
                          placeholder="Enter master passphrase…"
                          autoComplete="current-password"
                          className="w-full rounded-[6px] border border-outline-variant bg-surface-container-lowest px-3 py-2 pr-10 text-body-md text-on-surface focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        />
                        <button
                          type="button"
                          aria-label="Toggle passphrase visibility"
                          onClick={() => setShowPassphrase((v) => !v)}
                          className="absolute right-2 rounded p-1 text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <Icon name={showPassphrase ? 'visibility_off' : 'visibility'} size={18} />
                        </button>
                      </div>
                      <span className="text-label-sm text-on-surface-variant">
                        PBKDF2-SHA256 key derivation · Zero plaintext stored when locked
                      </span>
                    </label>

                    {error && (
                      <p role="alert" className="rounded border border-error bg-error-container px-3 py-2 text-label-sm text-on-error-container">
                        {error}
                      </p>
                    )}

                    <div className="flex items-center justify-between gap-4 pt-2">
                      <button
                        type="button"
                        onClick={() => startTransition(() => onNavigate('Vault'))}
                        className="text-label-sm text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
                      >
                        Manage encryption keys
                      </button>
                      <PrimaryButton type="submit" disabled={busy}>
                        <Icon name="lock_open" size={18} />
                        <span>{busy ? 'Decrypting…' : 'Decrypt & open entry'}</span>
                      </PrimaryButton>
                    </div>
                  </form>
                </section>
              ) : lockMode ? (
                <section className="mx-auto flex w-full max-w-prose flex-col gap-6 rounded border-2 border-secondary bg-surface-container-low p-8">
                  <div className="flex flex-col gap-1">
                    <h1 className="font-display text-headline-lg text-on-surface">
                      Seal “{activeEntry.title}”
                    </h1>
                    <p className="text-body-md text-on-surface-variant">
                      Choose a passphrase to encrypt this entry with AES-256-GCM and clear the plaintext from memory.
                    </p>
                  </div>

                  <form onSubmit={(event) => void handleEncrypt(event)} className="flex flex-col gap-4">
                    <label className="flex flex-col gap-1">
                      <span className="text-label-sm text-on-surface">Encryption passphrase</span>
                      <div className="relative flex items-center">
                        <input
                          type={showPassphrase ? 'text' : 'password'}
                          value={passphrase}
                          onChange={(event) => setPassphrase(event.target.value)}
                          placeholder="Enter passphrase…"
                          autoComplete="new-password"
                          className="w-full rounded-[6px] border border-outline-variant bg-surface-container-lowest px-3 py-2 pr-10 text-body-md text-on-surface focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        />
                        <button
                          type="button"
                          aria-label="Toggle passphrase visibility"
                          onClick={() => setShowPassphrase((v) => !v)}
                          className="absolute right-2 rounded p-1 text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <Icon name={showPassphrase ? 'visibility_off' : 'visibility'} size={18} />
                        </button>
                      </div>
                    </label>

                    {error && (
                      <p role="alert" className="rounded border border-error bg-error-container px-3 py-2 text-label-sm text-on-error-container">
                        {error}
                      </p>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-2">
                      <SecondaryButton onClick={clearFeedback}>Cancel</SecondaryButton>
                      <EncryptButton type="submit" disabled={busy}>
                        <Icon name="lock" size={18} />
                        <span>{busy ? 'Encrypting…' : 'Encrypt & lock'}</span>
                      </EncryptButton>
                    </div>
                  </form>
                </section>
              ) : (
                <article id="unlocked-panel" className="mx-auto flex w-full max-w-prose flex-col gap-6">
                  <header className="flex flex-col gap-2 border-b border-outline-variant pb-4">
                    <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      {activeEntry.createdAt} · Decrypted in memory
                    </span>
                    <input
                      aria-label="Journal entry title"
                      value={activeEntry.title}
                      onChange={(event) =>
                        onUpdateEntry({ ...activeEntry, title: event.target.value })
                      }
                      className="w-full bg-transparent font-display text-display-lg text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
                    />
                  </header>

                  <textarea
                    aria-label="Journal entry body"
                    rows={16}
                    value={activeEntry.plainBody ?? ''}
                    onChange={(event) =>
                      onUpdateEntry({
                        ...activeEntry,
                        plainBody: event.target.value,
                        updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' · '),
                      })
                    }
                    placeholder="Write freely. Encrypt this entry anytime to seal it client-side…"
                    className="w-full resize-none bg-transparent text-body-lg text-on-surface placeholder:text-on-surface-variant focus-visible:outline-none"
                  />
                </article>
              )}
            </ViewTransition>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
            <h1 className="font-display text-headline-md text-on-surface">No journal entries yet</h1>
            <p className="max-w-sm text-body-md text-on-surface-variant">
              Private entries are isolated from search and never converted into mindmaps.
            </p>
            <PrimaryButton onClick={onCreateEntry}>
              <Icon name="add" size={18} />
              <span>New entry</span>
            </PrimaryButton>
          </div>
        )}
      </main>
    </div>
  )
}
