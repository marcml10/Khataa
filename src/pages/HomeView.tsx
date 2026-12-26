import { startTransition } from 'react'
import { AccentMonoBadge, EncryptedBadge } from '../components/khataa/Badge.tsx'
import { PrimaryButton, SecondaryButton } from '../components/khataa/Button.tsx'
import { AccentCard, SurfaceCard } from '../components/khataa/Card.tsx'
import { Icon } from '../components/khataa/Icon.tsx'
import type { JournalEntry, MindMap, Note, Page, VaultSettings } from './types.ts'

export interface HomeViewProps {
  notes: readonly Note[]
  maps: readonly MindMap[]
  journalEntries: readonly JournalEntry[]
  vaultSettings: VaultSettings
  onNavigate: (page: Page) => void
  onOpenNote: (note: Note) => void
  onCreateNote: () => void
  onCreateMap: () => void
}

function countBullets(body: string): number {
  const matches = body.match(/^(?:#{1,3}\s+|[-*]\s+)/gm)
  return matches ? matches.length : 1
}

export default function HomeView({
  notes,
  maps,
  journalEntries,
  vaultSettings,
  onNavigate,
  onOpenNote,
  onCreateNote,
  onCreateMap,
}: HomeViewProps) {
  const recentNotes = [...notes].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 3)
  const latestJournal = journalEntries[0]
  const encryptedCount = journalEntries.filter((entry) => entry.encrypted).length

  const go = (page: Page) => {
    startTransition(() => onNavigate(page))
  }

  return (
    <main className="mx-auto flex w-full max-w-[1240px] flex-1 flex-col gap-6 p-8">
      {/* Hero Card */}
      <AccentCard tone="primary" className="flex items-center justify-between gap-8 p-7">
        <div className="flex max-w-2xl flex-col gap-2">
          <span className="text-label-sm tracking-wider text-primary uppercase">
            Private Thinking Studio
          </span>
          <h1 className="font-display text-display-lg text-on-surface text-balance">
            Welcome back to Khataa
          </h1>
          <p className="text-body-lg text-on-surface-variant text-pretty">
            Write notes that auto-draw into Excalidraw maps, sketch standalone diagrams, and keep personal journals encrypted.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <PrimaryButton onClick={onCreateNote}>
            <Icon name="edit_note" size={18} />
            <span>Write a note</span>
          </PrimaryButton>
          <SecondaryButton onClick={onCreateMap}>
            <Icon name="account_tree" size={18} />
            <span>New Excalidraw map</span>
          </SecondaryButton>
        </div>
      </AccentCard>

      {/* 3-Column Workspace Cards */}
      <section aria-label="Workspace modules" className="grid grid-cols-3 gap-6">
        <AccentCard tone="primary" className="flex flex-col justify-between gap-5">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded bg-surface-container text-primary">
                <Icon name="description" size={20} />
              </span>
              <AccentMonoBadge tone="primary">{notes.length} notes</AccentMonoBadge>
            </div>
            <div className="flex flex-col gap-1.5">
              <h2 className="font-display text-headline-md text-on-surface">
                Notes &amp; Auto-Maps
              </h2>
              <p className="text-body-md text-on-surface-variant">
                Write plain notes with headings and bullets; the algorithm draws your Excalidraw map in a switchable tab.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => go('Notes')}
            className="inline-flex w-fit items-center gap-1.5 text-label-lg text-primary transition-colors duration-state-change ease-state-change hover:text-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
          >
            <span>Open Notes</span>
            <Icon name="arrow_forward" size={16} />
          </button>
        </AccentCard>

        <AccentCard tone="tertiary" className="flex flex-col justify-between gap-5">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded bg-surface-container text-tertiary">
                <Icon name="account_tree" size={20} />
              </span>
              <AccentMonoBadge tone="tertiary">{maps.length} canvases</AccentMonoBadge>
            </div>
            <div className="flex flex-col gap-1.5">
              <h2 className="font-display text-headline-md text-on-surface">
                Excalidraw Mindmaps
              </h2>
              <p className="text-body-md text-on-surface-variant">
                Sketch standalone spatial diagrams or inspect auto-generated concept maps on an infinite dotted canvas.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => go('Mindmaps')}
            className="inline-flex w-fit items-center gap-1.5 text-label-lg text-tertiary transition-colors duration-state-change ease-state-change hover:text-on-tertiary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tertiary rounded-sm"
          >
            <span>Open Mindmaps</span>
            <Icon name="arrow_forward" size={16} />
          </button>
        </AccentCard>

        <AccentCard tone="secondary" className="flex flex-col justify-between gap-5">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded bg-secondary-container text-on-secondary-container">
                <Icon name="lock" size={20} />
              </span>
              <AccentMonoBadge tone="secondary">AES-256-GCM</AccentMonoBadge>
            </div>
            <div className="flex flex-col gap-1.5">
              <h2 className="font-display text-headline-md text-on-surface">
                Encrypted Journal
              </h2>
              <p className="text-body-md text-on-surface-variant">
                Private reflections encrypted client-side. Isolated from search and never converted into mindmaps.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => go('Journal')}
            className="inline-flex w-fit items-center gap-1.5 text-label-lg text-secondary transition-colors duration-state-change ease-state-change hover:text-on-secondary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary rounded-sm"
          >
            <span>Open Journal</span>
            <Icon name="arrow_forward" size={16} />
          </button>
        </AccentCard>
      </section>

      {/* Lower Grid: Recent notes (2 cols) + Private vault (1 col) */}
      <section className="grid grid-cols-3 gap-6">
        <SurfaceCard className="col-span-2 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4 border-b border-outline-variant pb-3">
            <h2 className="font-display text-headline-md text-on-surface">Recent notes</h2>
            <button
              type="button"
              onClick={() => go('Notes')}
              className="rounded-sm text-label-sm text-primary transition-colors duration-state-change ease-state-change hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              View all {notes.length}
            </button>
          </div>

          <div className="flex flex-col gap-2">
            {recentNotes.map((note) => (
              <button
                key={note.id}
                type="button"
                onClick={() => onOpenNote(note)}
                className="flex w-full items-center justify-between gap-4 rounded border border-outline-variant bg-surface-container-low px-4 py-3 text-left transition-colors duration-state-change ease-state-change hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-title-md text-on-surface">{note.title}</span>
                  <span className="truncate text-body-md text-on-surface-variant">
                    {note.excerpt} · {countBullets(note.body)} Excalidraw nodes
                  </span>
                </div>
                <span className="shrink-0 font-mono text-mono-sm text-on-surface-variant tabular-nums">
                  {note.date}
                </span>
              </button>
            ))}
            {recentNotes.length === 0 && (
              <p className="py-4 text-body-md text-on-surface-variant">
                No notes yet. Click “Write a note” to create your first note.
              </p>
            )}
          </div>
        </SurfaceCard>

        <SurfaceCard className="flex flex-col justify-between gap-5 bg-surface-container-low">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-headline-md text-on-surface">Private vault</h2>
              <EncryptedBadge>Encrypted</EncryptedBadge>
            </div>
            <p className="text-body-md text-on-surface-variant">
              {encryptedCount} of {journalEntries.length} journal entries sealed with AES-256-GCM. Auto-locks after {vaultSettings.autoLockMinutes} minutes of inactivity.
            </p>
            {latestJournal && (
              <div className="rounded border border-outline-variant bg-surface-container-lowest px-3 py-2.5">
                <div className="text-label-sm text-on-surface">
                  Latest: {vaultSettings.hideEncryptedTitles && latestJournal.encrypted ? 'Encrypted entry' : latestJournal.title}
                </div>
                <div className="mt-0.5 font-mono text-mono-sm text-on-surface-variant tabular-nums">
                  {latestJournal.updatedAt}
                </div>
              </div>
            )}
          </div>

          <SecondaryButton onClick={() => go('Vault')} className="w-full">
            <Icon name="shield" size={18} className="text-primary" />
            <span>Vault settings</span>
          </SecondaryButton>
        </SurfaceCard>
      </section>
    </main>
  )
}
