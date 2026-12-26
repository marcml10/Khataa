export interface IconProps {
  name: string
  className?: string
  filled?: boolean
  size?: number
}

export function Icon({ name, className = '', filled = false, size }: IconProps) {
  return (
    <span
      className={`material-symbols-outlined shrink-0 select-none ${className}`}
      aria-hidden="true"
      style={{
        ...(size ? { fontSize: `${size}px` } : undefined),
        ...(filled ? { fontVariationSettings: '"FILL" 1, "wght" 500, "GRAD" 0, "opsz" 20' } : undefined),
      }}
    >
      {name}
    </span>
  )
}
