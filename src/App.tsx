import { ViewTransition } from 'react'
import AppShell from './client/shell/AppShell.tsx'
import { useUiStore } from './client/store/uiStore.ts'
import { SurfaceCard } from './components/ui/Card.tsx'
import type { Page } from './pages/types.ts'

export type { NavProps, Page } from './pages/types.ts'

function ModePlaceholder({ page }: { page: Page }) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 p-8">
      <SurfaceCard className="flex flex-col gap-2">
        <h1 className="font-display text-headline-lg text-on-surface">{page}</h1>
        <p className="max-w-prose text-body-md text-on-surface-variant">
          Khataa workspace shell ready. This view is implemented in the next PR in the stack.
        </p>
      </SurfaceCard>
    </main>
  )
}

export default function App() {
  const activePage = useUiStore((state) => state.activePage)

  return (
    <AppShell>
      <ViewTransition key={activePage} enter="vt-fade-in" exit="vt-fade-out" default="none">
        <ModePlaceholder page={activePage} />
      </ViewTransition>
    </AppShell>
  )
}
