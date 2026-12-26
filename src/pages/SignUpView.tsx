import { useState, type FormEvent } from 'react'
import { deriveKeyFingerprint } from '../client/lib/crypto.ts'
import { PrimaryButton } from '../components/khataa/Button.tsx'
import { Icon } from '../components/khataa/Icon.tsx'
import { TextField } from '../components/khataa/Input.tsx'
import type { VaultSettings } from './types.ts'

export interface SignUpViewProps {
  defaultDisplayName: string
  defaultEmail: string
  onCreateVault: (patch: Partial<VaultSettings>) => void
  onNotice: (message: string) => void
}

export default function SignUpView({
  defaultDisplayName,
  defaultEmail,
  onCreateVault,
  onNotice,
}: SignUpViewProps) {
  const [displayName, setDisplayName] = useState(defaultDisplayName)
  const [email, setEmail] = useState(defaultEmail)
  const [passphrase, setPassphrase] = useState('')

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (passphrase.trim().length < 8) {
      onNotice('Master passphrase must be at least 8 characters.')
      return
    }
    const fingerprint = await deriveKeyFingerprint(passphrase)
    onCreateVault({
      displayName: displayName.trim() || 'Maya Lin',
      email: email.trim() || 'maya@khataa.studio',
      keyFingerprint: fingerprint,
    })
  }

  return (
    <form id="panel-signup" onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-4">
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
  )
}
