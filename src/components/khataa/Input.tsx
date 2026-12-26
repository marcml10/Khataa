import { useId, type InputHTMLAttributes, type Ref } from 'react'
import { Icon } from './Icon.tsx'

export interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  hint?: string
  error?: string
  ref?: Ref<HTMLInputElement>
}

export function TextField({ label, hint, error, id, className = '', ref, ...props }: FieldProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const hintId = hint ? `${inputId}-hint` : undefined
  const errorId = error ? `${inputId}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <label htmlFor={inputId} className="flex flex-col gap-1">
      <span className="text-label-sm text-on-surface">{label}</span>
      <input
        ref={ref}
        id={inputId}
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
        className={`w-full rounded-[6px] border bg-surface-container-lowest px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
          error ? 'border-error focus-visible:ring-error' : 'border-outline-variant focus-visible:border-primary'
        } ${className}`}
        {...props}
      />
      {error && (
        <span id={errorId} role="alert" className="text-label-sm text-error">
          {error}
        </span>
      )}
      {hint && !error && (
        <span id={hintId} className="text-label-sm text-on-surface-variant">
          {hint}
        </span>
      )}
    </label>
  )
}

export function SearchField({
  label = 'Search',
  placeholder = 'Search…',
  className = '',
  id,
  ref,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label?: string
  ref?: Ref<HTMLInputElement>
}) {
  const generatedId = useId()
  const inputId = id ?? generatedId

  return (
    <label htmlFor={inputId} className="relative flex w-full items-center">
      <span className="sr-only">{label}</span>
      <Icon
        name="search"
        size={18}
        className="pointer-events-none absolute left-3 text-on-surface-variant"
      />
      <input
        ref={ref}
        id={inputId}
        type="search"
        placeholder={placeholder}
        autoComplete="off"
        className={`w-full rounded-[6px] border border-outline-variant bg-surface-container-lowest py-2 pl-9 pr-3 text-body-md text-on-surface placeholder:text-on-surface-variant transition-colors duration-state-change ease-state-change focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${className}`}
        {...props}
      />
    </label>
  )
}
