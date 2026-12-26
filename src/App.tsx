import { Suspense, ViewTransition, lazy, startTransition, useEffect, useState } from 'react'
import { TooltipProvider } from '@/components/ui/tooltip'
import { defaultVaultSettings, seedJournalEntries, seedMaps, seedNotes } from './client/data/seedData.ts'
import CommandPalette from './client/features/search/CommandPalette.tsx'
import { isMindMapRecord } from './client/lib/mapDraft.ts'
import { isNoteRecord, readSessionJson, writeSessionJson } from './client/lib/sessionStorage.ts'
import AppShell from './client/shell/AppShell.tsx'
import { useUiStore } from './client/store/uiStore.ts'
import HomeView from './pages/HomeView.tsx'
import JournalView from './pages/JournalView.tsx'
import NotesView from './pages/NotesView.tsx'
import VaultAuthGate from './pages/VaultAuthGate.tsx'
import VaultView from './pages/VaultView.tsx'
import type { JournalEntry, MindMap, Note, VaultSettings } from './pages/types.ts'

export type { NavProps, Page } from './pages/types.ts'

const MindmapsView = lazy(() => import('./pages/MindmapsView.tsx'))

const NOTES_STORAGE_KEY = 'khataa:notes:v2'
const MAPS_STORAGE_KEY = 'khataa:maps:v2'
const JOURNAL_STORAGE_KEY = 'khataa:journal:v2'
const VAULT_STORAGE_KEY = 'khataa:vault:v2'

function isNoteArray(value: unknown): value is Note[] {
  return Array.isArray(value) && value.every(isNoteRecord)
}

function isMindMapArray(value: unknown): value is MindMap[] {
  return Array.isArray(value) && value.every(isMindMapRecord)
}

function isJournalArray(value: unknown): value is JournalEntry[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        item &&
        typeof item === 'object' &&
        typeof (item as Partial<JournalEntry>).id === 'string' &&
        typeof (item as Partial<JournalEntry>).title === 'string' &&
        typeof (item as Partial<JournalEntry>).encrypted === 'boolean',
    )
  )
}

function isVaultSettings(value: unknown): value is VaultSettings {
  if (!value || typeof value !== 'object') return false
  const s = value as Partial<VaultSettings>
  return (
    (s.autoLockMinutes === 5 || s.autoLockMinutes === 15 || s.autoLockMinutes === 60) &&
    typeof s.encryptByDefault === 'boolean' &&
    typeof s.hideEncryptedTitles === 'boolean' &&
    typeof s.keyFingerprint === 'string'
  )
}

export default function App() {
  const activePage = useUiStore((state) => state.activePage)
  const navigate = useUiStore((state) => state.navigate)
  const vaultLocked = useUiStore((state) => state.vaultLocked)
  const lockVault = useUiStore((state) => state.lockVault)
  const unlockVault = useUiStore((state) => state.unlockVault)
  const setActiveNoteId = useUiStore((state) => state.setActiveNoteId)
  const setActiveJournalId = useUiStore((state) => state.setActiveJournalId)
  const setEditingMapId = useUiStore((state) => state.setEditingMapId)

  const [notes, setNotes] = useState<Note[]>(() => readSessionJson(NOTES_STORAGE_KEY, isNoteArray) ?? seedNotes)
  const [maps, setMaps] = useState<MindMap[]>(() => readSessionJson(MAPS_STORAGE_KEY, isMindMapArray) ?? seedMaps)
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(
    () => readSessionJson(JOURNAL_STORAGE_KEY, isJournalArray) ?? seedJournalEntries,
  )
  const [vaultSettings, setVaultSettings] = useState<VaultSettings>(
    () => readSessionJson(VAULT_STORAGE_KEY, isVaultSettings) ?? defaultVaultSettings,
  )

  useEffect(() => {
    writeSessionJson(NOTES_STORAGE_KEY, notes)
  }, [notes])

  useEffect(() => {
    writeSessionJson(MAPS_STORAGE_KEY, maps)
  }, [maps])

  useEffect(() => {
    writeSessionJson(JOURNAL_STORAGE_KEY, journalEntries)
  }, [journalEntries])

  useEffect(() => {
    writeSessionJson(VAULT_STORAGE_KEY, vaultSettings)
  }, [vaultSettings])

  const handleOpenNote = (note: Note) => {
    startTransition(() => {
      setActiveNoteId(note.id)
      navigate('Notes')
    })
  }

  const handleCreateNote = () => {
    const now = new Date()
    const created: Note = {
      id: `note-${Date.now()}`,
      updatedAt: now.getTime(),
      title: 'Untitled note',
      category: 'PERSONAL',
      date: now.toISOString().slice(0, 10),
      color: 'primary',
      tags: [],
      syncedMap: true,
      excerpt: 'Start writing to auto-generate your Excalidraw mindmap.',
      body: '# Untitled note\n\n- First idea\n',
      scheduledFor: null,
    }
    setNotes((prev) => [created, ...prev])
    startTransition(() => {
      setActiveNoteId(created.id)
      navigate('Notes')
    })
  }

  const handleUpdateNote = (updated: Note) => {
    setNotes((prev) => prev.map((note) => (note.id === updated.id ? updated : note)))
  }

  const handleDeleteNote = (id: string) => {
    setNotes((prev) => prev.filter((note) => note.id !== id))
    if (useUiStore.getState().activeNoteId === id) {
      setActiveNoteId(null)
    }
  }

  const handleCreateMap = () => {
    const newMap: MindMap = {
      id: `map-${Date.now()}`,
      title: 'Untitled map',
      updatedAt: Date.now(),
      kind: 'standalone',
      elements: [],
      appState: { viewBackgroundColor: '#F8F5FF' },
      files: {},
    }
    setMaps((prev) => [newMap, ...prev])
    startTransition(() => {
      setEditingMapId(newMap.id)
      navigate('Mindmaps')
    })
  }

  const handleUpdateMap = (updated: MindMap) => {
    setMaps((prev) => prev.map((map) => (map.id === updated.id ? updated : map)))
  }

  const handleDeleteMap = (id: string) => {
    setMaps((prev) => prev.filter((map) => map.id !== id))
    if (useUiStore.getState().editingMapId === id) {
      setEditingMapId(null)
    }
  }

  const handleOpenInMindmaps = (note: Note) => {
    const existing = maps.find((map) => map.sourceNoteId === note.id)
    if (existing) {
      startTransition(() => {
        setEditingMapId(existing.id)
        navigate('Mindmaps')
      })
      return
    }
    const created: MindMap = {
      id: `map-sync-${note.id}`,
      title: note.title || 'Untitled map',
      updatedAt: Date.now(),
      kind: 'synced',
      sourceNoteId: note.id,
      elements: [],
      appState: { viewBackgroundColor: '#F8F5FF' },
      files: {},
    }
    setMaps((prev) => [created, ...prev])
    startTransition(() => {
      setEditingMapId(created.id)
      navigate('Mindmaps')
    })
  }

  const handleCreateJournal = () => {
    const stamp = new Date().toISOString().slice(0, 16).replace('T', ' · ')
    const entry: JournalEntry = {
      id: `journal-${Date.now()}`,
      title: 'Untitled reflection',
      createdAt: stamp,
      updatedAt: stamp,
      encrypted: false,
      plainBody: '',
      keyFingerprint: vaultSettings.keyFingerprint,
    }
    setJournalEntries((prev) => [entry, ...prev])
    startTransition(() => setActiveJournalId(entry.id))
  }

  const handleUpdateJournal = (updated: JournalEntry) => {
    setJournalEntries((prev) => prev.map((entry) => (entry.id === updated.id ? updated : entry)))
  }

  const handleDeleteJournal = (id: string) => {
    setJournalEntries((prev) => prev.filter((entry) => entry.id !== id))
    if (useUiStore.getState().activeJournalId === id) {
      setActiveJournalId(null)
    }
  }

  const handleUpdateVaultSettings = (patch: Partial<VaultSettings>) => {
    setVaultSettings((prev) => ({ ...prev, ...patch }))
  }

  const handlePurgeKeys = () => {
    lockVault()
  }

  if (vaultLocked) {
    return (
      <VaultAuthGate
        settings={vaultSettings}
        onUnlock={unlockVault}
        onUpdateSettings={handleUpdateVaultSettings}
      />
    )
  }

  return (
    <TooltipProvider>
      <AppShell>
        <ViewTransition key={activePage} enter="vt-fade-in" exit="vt-fade-out" default="none">
          {activePage === 'Home' ? (
            <HomeView
              notes={notes}
              maps={maps}
              journalEntries={journalEntries}
              vaultSettings={vaultSettings}
              onNavigate={navigate}
              onOpenNote={handleOpenNote}
              onCreateNote={handleCreateNote}
              onCreateMap={handleCreateMap}
            />
          ) : activePage === 'Notes' ? (
            <NotesView
              notes={notes}
              onCreateNote={handleCreateNote}
              onUpdateNote={handleUpdateNote}
              onDeleteNote={handleDeleteNote}
              onOpenInMindmaps={handleOpenInMindmaps}
            />
          ) : activePage === 'Mindmaps' ? (
            <Suspense
              fallback={
                <main className="flex flex-1 items-center justify-center p-8 text-body-md text-on-surface-variant">
                  Loading Excalidraw canvas…
                </main>
              }
            >
              <MindmapsView
                maps={maps}
                notes={notes}
                onCreateMap={handleCreateMap}
                onUpdateMap={handleUpdateMap}
                onDeleteMap={handleDeleteMap}
                onOpenNote={handleOpenNote}
              />
            </Suspense>
          ) : activePage === 'Journal' ? (
            <JournalView
              entries={journalEntries}
              vaultSettings={vaultSettings}
              onCreateEntry={handleCreateJournal}
              onUpdateEntry={handleUpdateJournal}
              onDeleteEntry={handleDeleteJournal}
              onNavigate={navigate}
            />
          ) : (
            <VaultView
              settings={vaultSettings}
              notes={notes}
              maps={maps}
              journalEntries={journalEntries}
              onUpdateSettings={handleUpdateVaultSettings}
              onPurgeKeys={handlePurgeKeys}
            />
          )}
        </ViewTransition>
        <CommandPalette
          notes={notes}
          onSelectNote={handleOpenNote}
          onCreateNote={handleCreateNote}
        />
      </AppShell>
    </TooltipProvider>
  )
}
