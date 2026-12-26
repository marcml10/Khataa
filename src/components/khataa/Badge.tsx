import type { ReactNode } from 'react'
import { Icon } from './Icon.tsx'

export function NumericBadge({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full bg-surface-container-high px-2 py-0.5 font-mono text-mono-sm text-on-surface tabular-nums ${className}`}
    >
      {children}
    </span>
  )
}

export function EncryptedBadge({ children = 'Encrypted', className = '' }: { children?: ReactNode; className?: string }) {
  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1 rounded-full bg-secondary-container px-2 py-0.5 text-label-sm text-on-secondary-container ${className}`}
    >
      <Icon name="lock" size={14} />
      <span>{children}</span>
    </span>
  )
}

export function UnlockedBadge({ children = 'Unlocked', className = '' }: { children?: ReactNode; className?: string }) {
  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1 rounded-full bg-surface-container px-2 py-0.5 text-label-sm text-primary ${className}`}
    >
      <Icon name="lock_open" size={14} />
      <span>{children}</span>
    </span>
  )
}

export function TagBadge({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-surface-container px-2 py-0.5 text-label-sm text-on-surface-variant ${className}`}
    >
      {children}
    </span>
  )
}

export function AccentMonoBadge({
  tone = 'primary',
  children,
  className = '',
}: {
  tone?: 'primary' | 'secondary' | 'tertiary'
  children: ReactNode
  className?: string
}) {
  const toneClass =
    tone === 'secondary'
      ? 'bg-secondary-container text-on-secondary-container'
      : tone === 'tertiary'
        ? 'bg-tertiary-container text-on-tertiary-container'
        : 'bg-surface-container text-primary'
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-mono-sm tabular-nums ${toneClass} ${className}`}
    >
      {children}
    </span>
  )
}

export function StatusDot({ tone = 'secondary', label }: { tone?: 'primary' | 'secondary' | 'tertiary'; label: string }) {
  const bg = tone === 'primary' ? 'bg-primary' : tone === 'tertiary' ? 'bg-tertiary-container' : 'bg-secondary'
  return <span role="status" aria-label={label} className={`inline-block h-2 w-2 rounded-full ${bg}`} />
}
