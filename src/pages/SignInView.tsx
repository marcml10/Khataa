import { useState, type FormEvent } from 'react'
import { PrimaryButton } from '../components/khataa/Button.tsx'
import { Icon } from '../components/khataa/Icon.tsx'
import { TextField } from '../components/khataa/Input.tsx'

export interface SignInViewProps {
  defaultEmail: string
  onSubmit: () => void
  onForgotPassword: () => void
}

export default function SignInView({
  defaultEmail,
  onSubmit,
  onForgotPassword,
}: SignInViewProps) {
  const [email, setEmail] = useState(defaultEmail)
  const [password, setPassword] = useState('')
  const [showSecret, setShowSecret] = useState(false)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    onSubmit()
  }

  return (
    <form id="panel-signin" onSubmit={handleSubmit} className="flex flex-col gap-4">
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
            onClick={onForgotPassword}
            className="text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
          >
            Forgot password?
          </button>
        </span>
        <div className="relative flex items-center">
          <input
            type={showSecret ? 'text' : 'password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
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
  )
}
