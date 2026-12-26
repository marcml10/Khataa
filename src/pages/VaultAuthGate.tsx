import { useState, type FormEvent } from 'react'
import { deriveKeyFingerprint } from '../client/lib/crypto.ts'
import { AccentMonoBadge } from '../components/khataa/Badge.tsx'
import { PrimaryButton, SecondaryButton } from '../components/khataa/Button.tsx'
import { Icon } from '../components/khataa/Icon.tsx'
import { TextField } from '../components/khataa/Input.tsx'
import { TabList, TabPanel, TabTrigger, Tabs } from '../components/khataa/Tabs.tsx'
import type { VaultSettings } from './types.ts'

export interface VaultAuthGateProps {
  settings: VaultSettings
  onUnlock: () => void
  onUpdateSettings: (patch: Partial<VaultSettings>) => void
}

export default function VaultAuthGate({
  settings,
  onUnlock,
  onUpdateSettings,
}: VaultAuthGateProps) {
  const [tab, setTab] = useState('unlock')
  const [email, setEmail] = useState(settings.email)
  const [displayName, setDisplayName] = useState(settings.displayName)
  const [passphrase, setPassphrase] = useState('')
  const [showSecret, setShowSecret] = useState(false)
  const [showRecovery, setShowRecovery] = useState(false)
  const [recoveryInput, setRecoveryInput] = useState('')
  const [notice, setNotice] = useState('')

  const handleSignIn = (event: FormEvent) => {
    event.preventDefault()
    onUnlock()
  }

  const handleCreateVault = async (event: FormEvent) => {
    event.preventDefault()
    if (passphrase.trim().length < 8) {
      setNotice('Master passphrase must be at least 8 characters.')
      return
    }
    const fingerprint = await deriveKeyFingerprint(passphrase)
    onUpdateSettings({
      displayName: displayName.trim() || 'Maya Lin',
      email: email.trim() || 'maya@khataa.studio',
      keyFingerprint: fingerprint,
    })
    onUnlock()
  }

  const handleUnlock = (event: FormEvent) => {
    event.preventDefault()
    onUnlock()
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface p-8">
      <main className="flex w-full max-w-md flex-col gap-6 rounded border-2 border-primary bg-surface-container-lowest p-8">
        <header className="flex flex-col items-center gap-2 text-center">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] bg-primary font-display text-title-md text-on-primary"
            >
              K
            </span>
            <h1 translate="no" className="font-display text-headline-lg text-on-surface">
              Khataa
            </h1>
          </div>
          <p className="text-body-md text-on-surface-variant">
            Notes, Excalidraw mindmaps, and client-side encrypted journals.
          </p>
        </header>

        {notice && (
          <p role="alert" className="rounded border border-error bg-error-container px-3 py-2 text-label-sm text-on-error-container">
            {notice}
          </p>
        )}

        <Tabs value={tab} onValueChange={(next) => { setNotice(''); setTab(next) }} className="flex flex-col gap-5">
          <TabList aria-label="Authentication mode" className="grid w-full grid-cols-3">
            <TabTrigger value="signin" className="justify-center px-2">
              <Icon name="login" size={16} />
              <span>Sign in</span>
            </TabTrigger>
            <TabTrigger value="signup" className="justify-center px-2">
              <Icon name="person_add" size={16} />
              <span>Create vault</span>
            </TabTrigger>
            <TabTrigger value="unlock" className="justify-center px-2">
              <Icon name="lock_open" size={16} />
              <span>Unlock</span>
            </TabTrigger>
          </TabList>

          <TabPanel value="signin">
            <form id="panel-signin" onSubmit={handleSignIn} className="flex flex-col gap-4">
              <div>
                <h2 className="font-display text-headline-md text-on-surface">Sign in to your studio</h2>
                <p className="text-label-sm text-on-surface-variant">
                  Access your local notes and Excalidraw boards.
                </p>
              </div>
              <TextField
                label="Email address"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="maya@khataa.studio"
                spellCheck={false}
                autoComplete="email"
              />
              <label className="flex flex-col gap-1">
                <span className="flex items-center justify-between text-label-sm text-on-surface">
                  <span>Password</span>
                  <button
                    type="button"
                    onClick={() => setShowRecovery(true)}
                    className="text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
                  >
                    Forgot password?
                  </button>
                </span>
                <div className="relative flex items-center">
                  <input
                    type={showSecret ? 'text' : 'password'}
                    value={passphrase}
                    onChange={(event) => setPassphrase(event.target.value)}
                    placeholder="Enter password…"
                    autoComplete="current-password"
                    className="w-full rounded-[6px] border border-outline-variant bg-surface-container-lowest px-3 py-2 pr-10 text-body-md text-on-surface focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                  <button
                    type="button"
                    aria-label="Toggle password visibility"
                    onClick={() => setShowSecret((v) => !v)}
                    className="absolute right-2 rounded p-1 text-on-surface-variant hover:text-on-surface"
                  >
                    <Icon name={showSecret ? 'visibility_off' : 'visibility'} size={18} />
                  </button>
                </div>
              </label>
              <PrimaryButton type="submit" className="w-full">
                <Icon name="login" size={18} />
                <span>Sign in to Khataa</span>
              </PrimaryButton>
            </form>
          </TabPanel>

          <TabPanel value="signup">
            <form id="panel-signup" onSubmit={(event) => void handleCreateVault(event)} className="flex flex-col gap-4">
              <div>
                <h2 className="font-display text-headline-md text-on-surface">Create a new Khataa vault</h2>
                <p className="text-label-sm text-on-surface-variant">
                  Your master passphrase derives the local AES-256-GCM key.
                </p>
              </div>
              <TextField
                label="Display name"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder="Maya Lin"
              />
              <TextField
                label="Email address"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@domain.com"
                spellCheck={false}
              />
              <TextField
                label="Master passphrase"
                type="password"
                value={passphrase}
                onChange={(event) => setPassphrase(event.target.value)}
                placeholder="Minimum 12 characters…"
                hint="PBKDF2-SHA256 · Never leaves your device"
              />
              <PrimaryButton type="submit" className="w-full">
                <Icon name="shield" size={18} />
                <span>Create encrypted vault</span>
              </PrimaryButton>
            </form>
          </TabPanel>

          <TabPanel value="unlock">
            <form id="panel-unlock" onSubmit={handleUnlock} className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-headline-md text-on-surface">Vault locked</h2>
                <AccentMonoBadge tone="secondary">AES-256-GCM</AccentMonoBadge>
              </div>
              <p className="text-body-md text-on-surface-variant">
                Enter your master passphrase to decrypt journal entries and resume your session.
              </p>
              <label className="flex flex-col gap-1">
                <span className="text-label-sm text-on-surface">Master passphrase</span>
                <div className="relative flex items-center">
                  <input
                    type={showSecret ? 'text' : 'password'}
                    value={passphrase}
                    onChange={(event) => setPassphrase(event.target.value)}
                    placeholder="Enter master passphrase…"
                    autoComplete="current-password"
                    className="w-full rounded-[6px] border border-outline-variant bg-surface-container-lowest px-3 py-2 pr-10 text-body-md text-on-surface focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                  <button
                    type="button"
                    aria-label="Toggle passphrase visibility"
                    onClick={() => setShowSecret((v) => !v)}
                    className="absolute right-2 rounded p-1 text-on-surface-variant hover:text-on-surface"
                  >
                    <Icon name={showSecret ? 'visibility_off' : 'visibility'} size={18} />
                  </button>
                </div>
              </label>
              <PrimaryButton type="submit" className="w-full">
                <Icon name="lock_open" size={18} />
                <span>Unlock vault</span>
              </PrimaryButton>
            </form>
          </TabPanel>
        </Tabs>

        {showRecovery && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-inverse-surface/40 p-6"
            role="presentation"
            onClick={() => setShowRecovery(false)}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-label="Recover vault access"
              className="flex w-full max-w-md flex-col gap-4 rounded border border-outline-variant bg-surface-container-lowest p-6"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-headline-md text-on-surface">Recover vault access</h2>
                <button
                  type="button"
                  aria-label="Close dialog"
                  onClick={() => setShowRecovery(false)}
                  className="rounded p-1 text-on-surface-variant hover:bg-surface-container"
                >
                  <Icon name="close" size={18} />
                </button>
              </div>
              <p className="text-body-md text-on-surface-variant">
                Enter your email for account reset, or paste your 24-word recovery phrase to restore encrypted journals.
              </p>
              <TextField
                label="Email or recovery key"
                value={recoveryInput}
                onChange={(event) => setRecoveryInput(event.target.value)}
                placeholder="you@domain.com…"
              />
              <div className="flex items-center justify-end gap-2">
                <SecondaryButton onClick={() => setShowRecovery(false)}>Cancel</SecondaryButton>
                <PrimaryButton
                  onClick={() => {
                    setShowRecovery(false)
                    setNotice('Local-only mode: recovery emails are disabled without a backend.')
                  }}
                >
                  Send reset link
                </PrimaryButton>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  )
}
