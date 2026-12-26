import type { ButtonHTMLAttributes, Ref } from 'react'

type ButtonBaseProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  ref?: Ref<HTMLButtonElement>
}

const focusBase =
  'inline-flex items-center justify-center gap-2 rounded-[6px] px-4 py-2 text-label-lg transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

export function PrimaryButton({ className = '', type = 'button', ...props }: ButtonBaseProps) {
  return (
    <button
      type={type}
      className={`${focusBase} bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container focus-visible:ring-primary disabled:bg-surface-container-highest disabled:text-on-surface-variant ${className}`}
      {...props}
    />
  )
}

export function SecondaryButton({ className = '', type = 'button', ...props }: ButtonBaseProps) {
  return (
    <button
      type={type}
      className={`${focusBase} border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container focus-visible:ring-primary ${className}`}
      {...props}
    />
  )
}

export function EncryptButton({ className = '', type = 'button', ...props }: ButtonBaseProps) {
  return (
    <button
      type={type}
      className={`${focusBase} bg-secondary text-on-secondary hover:bg-error focus-visible:ring-secondary ${className}`}
      {...props}
    />
  )
}

export function DangerButton({ className = '', type = 'button', ...props }: ButtonBaseProps) {
  return (
    <button
      type={type}
      className={`${focusBase} bg-error text-on-error hover:bg-secondary focus-visible:ring-error ${className}`}
      {...props}
    />
  )
}

export function GhostButton({ className = '', type = 'button', ...props }: ButtonBaseProps) {
  return (
    <button
      type={type}
      className={`${focusBase} text-on-surface-variant hover:bg-surface-container hover:text-on-surface focus-visible:ring-primary ${className}`}
      {...props}
    />
  )
}

export function IconButton({
  className = '',
  type = 'button',
  ...props
}: ButtonBaseProps & { 'aria-label': string }) {
  return (
    <button
      type={type}
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-outline-variant bg-surface-container-lowest text-on-surface transition-colors duration-state-change ease-state-change hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...props}
    />
  )
}
