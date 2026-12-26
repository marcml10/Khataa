import { useState, type FormEvent } from 'react'
import { AccentMonoBadge } from '../components/khataa/Badge.tsx'
import { PrimaryButton, SecondaryButton } from '../components/khataa/Button.tsx'
import { Icon } from '../components/khataa/Icon.tsx'
import { TextField } from '../components/khataa/Input.tsx'
import { TabList, TabPanel, TabTrigger, Tabs } from '../components/khataa/Tabs.tsx'
import SignInView from './SignInView.tsx'
import SignUpView from './SignUpView.tsx'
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
  const [passphrase, setPassphrase] = useState('')
  const [showSecret, setShowSecret] = useState(false)
  const [showRecovery, setShowRecovery] = useState(false)
  const [recoveryInput, setRecoveryInput] = useState('')
  const [notice, setNotice] = useState('')

  const handleCreateVault = (patch: Partial<VaultSettings>) => {
    onUpdateSettings(patch)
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
            <SignInView
              defaultEmail={settings.email}
              onSubmit={onUnlock}
              onForgotPassword={() => setShowRecovery(true)}
            />
          </TabPanel>

          <TabPanel value="signup">
            <SignUpView
              defaultDisplayName={settings.displayName}
              defaultEmail={settings.email}
              onCreateVault={handleCreateVault}
              onNotice={setNotice}
            />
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
