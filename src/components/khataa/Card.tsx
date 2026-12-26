import type { HTMLAttributes, ReactNode, Ref } from 'react'

export function SurfaceCard({
  className = '',
  children,
  ref,
  ...props
}: HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLElement>; children: ReactNode }) {
  return (
    <section
      ref={ref}
      className={`rounded border border-outline-variant bg-surface-container-lowest p-6 ${className}`}
      {...props}
    >
      {children}
    </section>
  )
}

export function AccentCard({
  tone = 'primary',
  className = '',
  children,
  ...props
}: HTMLAttributes<HTMLElement> & {
  tone?: 'primary' | 'secondary' | 'tertiary'
  children: ReactNode
}) {
  const border =
    tone === 'secondary'
      ? 'border-secondary'
      : tone === 'tertiary'
        ? 'border-tertiary'
        : 'border-primary'
  return (
    <article
      className={`rounded border-2 ${border} bg-surface-container-lowest p-6 ${className}`}
      {...props}
    >
      {children}
    </article>
  )
}
