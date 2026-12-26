import { createContext, use, useId, type ReactNode } from 'react'

interface TabsContextValue {
  activeValue: string
  onChange: (value: string) => void
  baseId: string
}

const TabsContext = createContext<TabsContextValue | null>(null)

function useTabsContext() {
  const ctx = use(TabsContext)
  if (!ctx) {
    throw new Error('Tab components must be rendered inside <Tabs>.')
  }
  return ctx
}

export function Tabs({
  value,
  onValueChange,
  children,
  className = '',
}: {
  value: string
  onValueChange: (value: string) => void
  children: ReactNode
  className?: string
}) {
  const baseId = useId()
  return (
    <TabsContext.Provider value={{ activeValue: value, onChange: onValueChange, baseId }}>
      <div className={className}>{children}</div>
    </TabsContext.Provider>
  )
}

export function TabList({
  'aria-label': ariaLabel,
  children,
  className = '',
}: {
  'aria-label': string
  children: ReactNode
  className?: string
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex items-center gap-1 rounded border border-outline-variant bg-surface-container p-1 ${className}`}
    >
      {children}
    </div>
  )
}

export function TabTrigger({
  value,
  children,
  className = '',
}: {
  value: string
  children: ReactNode
  className?: string
}) {
  const { activeValue, onChange, baseId } = useTabsContext()
  const active = activeValue === value
  return (
    <button
      type="button"
      role="tab"
      id={`${baseId}-tab-${value}`}
      aria-selected={active}
      aria-controls={`${baseId}-panel-${value}`}
      tabIndex={active ? 0 : -1}
      onClick={() => onChange(value)}
      className={`inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-label-lg transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
        active
          ? 'border border-outline-variant bg-surface-container-lowest text-primary'
          : 'border border-transparent text-on-surface-variant hover:text-on-surface'
      } ${className}`}
    >
      {children}
    </button>
  )
}

export function TabPanel({
  value,
  children,
  className = '',
}: {
  value: string
  children: ReactNode
  className?: string
}) {
  const { activeValue, baseId } = useTabsContext()
  if (activeValue !== value) return null
  return (
    <div
      role="tabpanel"
      id={`${baseId}-panel-${value}`}
      aria-labelledby={`${baseId}-tab-${value}`}
      tabIndex={0}
      className={className}
    >
      {children}
    </div>
  )
}
