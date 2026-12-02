import { Suspense, lazy, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useOptionalApiClient } from './client/api/client'
import CommandPalette from './client/features/search/CommandPalette'
import { clearMapDraftSession, isMindMapRecord, readMapDraftSession, writeMapDraftSession } from './client/lib/mapDraft'
import { isNoteRecord, readSessionJson, writeSessionJson } from './client/lib/sessionStorage'
import {
  useDashboardQuery,
  useSettingsQuery,
  useUpdateSettingsMutation,
} from './client/queries/insights'
import { useMindMapsQuery, useSaveMindMapMutation } from './client/queries/maps'
import {
  useCreateNoteMutation,
  useDeleteNoteMutation,
  useNotesQuery,
  useUpdateNoteMutation,
} from './client/queries/notes'
import AppShell from './client/shell/AppShell'
import { useUiStore } from './client/store/uiStore'
import CalendarContent from './pages/CalendarContent'
import DashboardContent from './pages/DashboardContent'
import HomeContent from './pages/HomeContent'
import LibraryContent from './pages/LibraryContent'
import NoteComposer from './pages/components/NoteComposer'
import SettingsContent from './pages/SettingsContent'
import type { LibraryFilter, MindMap, Note, NoteFolder, Page } from './pages/types'
import type { DashboardStats, UpdateSettingsInput, WorkspaceSettings } from './shared/contracts'

export type { NavProps, Page } from './pages/types'

const MapEditor = lazy(() => import('./pages/MapEditor'))

const LOCAL_NOTES_SESSION_KEY = 'khataa:local-notes:v1'
const LOCAL_MAPS_SESSION_KEY = 'khataa:local-maps:v1'

const initialNotes: Note[] = [
  { id: 'note-1', updatedAt: 3, title: 'A quieter kind of productivity', category: 'PERSONAL', date: 'Today, 9:42 AM', color: 'lavender', excerpt: 'Make room for the work that matters. A few thoughts on slowing down, finding focus, and building a rhythm that lasts.', body: 'Make room for the work that matters. A few thoughts on slowing down, finding focus, and building a rhythm that lasts.', scheduledFor: null },
  { id: 'note-2', updatedAt: 2, title: 'Ideas for the next chapter', category: 'WORKSPACE', date: 'Yesterday', color: 'peach', excerpt: 'A collection of directions to explore, questions to ask, and little sparks worth following.', body: 'A collection of directions to explore, questions to ask, and little sparks worth following.', scheduledFor: null },
  { id: 'note-3', updatedAt: 1, title: 'Reading list · autumn', category: 'READING', date: 'Oct 21', color: 'mint', excerpt: 'Books and essays to spend a slow Sunday with. Start with the ones that make you curious.', body: 'Books and essays to spend a slow Sunday with. Start with the ones that make you curious.', scheduledFor: null },
]
const initialMaps: MindMap[] = [{ id: 'map-1', title: 'Next chapter', updatedAt: 1, elements: [], appState: { viewBackgroundColor: '#ffffff' }, files: {} }]

function isNoteArray(value: unknown): value is Note[] {
  return Array.isArray(value) && value.every(isNoteRecord)
}

function isMindMapArray(value: unknown): value is MindMap[] {
  return Array.isArray(value) && value.every(isMindMapRecord)
}

function categoryToFolder(category: string): NoteFolder {
  if (category === 'PERSONAL') return 'Personal'
  if (category === 'WORKSPACE') return 'Workspace'
  return 'Reading list'
}

function PageHeader({ activePage, onCreate, onCreateMap, createLabel = 'New note' }: { activePage: Page; onCreate?: () => void; onCreateMap?: () => void; createLabel?: string }) {
  const createAction = createLabel === 'New map' ? onCreateMap : onCreate
  return <header className="page-header"><div><div className="eyebrow">THURSDAY, OCTOBER 24, 2024</div><h1>{activePage === 'Home' ? 'Good morning, Alex' : activePage}</h1><p>{activePage === 'Home' ? 'A little space for all the things on your mind.' : `Your ${activePage.toLowerCase()} space, just the way you left it.`}</p></div>{createAction && <button className="primary-button" onClick={createAction}><span>＋</span> {createLabel}</button>}</header>
}

function PageBody({ activePage, query, notes, maps, stats, settings, canManage, libraryFilter, setLibraryFilter, onNavigate, onDelete, onShare, onEdit, onOpenMap, onUpdateSettings }: { activePage: Page; query: string; notes: Note[]; maps: MindMap[]; stats?: DashboardStats; settings?: WorkspaceSettings; canManage: boolean; libraryFilter: LibraryFilter; setLibraryFilter: (filter: LibraryFilter) => void; onNavigate: (page: Page) => void; onDelete: (id: string) => void; onShare: () => void; onEdit: (note: Note) => void; onOpenMap: (mindMap: MindMap) => void; onUpdateSettings?: (patch: UpdateSettingsInput) => void }) {
  const noteProps = { notes, query, canManage, onDelete, onShare, onEdit }
  switch (activePage) {
    case 'Home': return <HomeContent {...noteProps} maps={maps} onNavigate={onNavigate} setLibraryFilter={setLibraryFilter} onOpenMap={onOpenMap} />
    case 'Library': return <LibraryContent {...noteProps} maps={maps} filter={libraryFilter} setFilter={setLibraryFilter} onOpenMap={onOpenMap} />
    case 'Calendar': return <CalendarContent notes={notes} onEditNote={onEdit} />
    case 'Dashboard': return <DashboardContent stats={stats} notes={notes} maps={maps} />
    case 'Settings': return <SettingsContent settings={settings} onUpdate={onUpdateSettings} />
  }
}

function WorkspaceContent({ activePage, query, notes, maps, stats, settings, canManage, libraryFilter, setLibraryFilter, onNavigate, onDelete, onShare, onEdit, onOpenMap, onUpdateSettings, onCreate, onCreateMap, toast }: { activePage: Page; query: string; notes: Note[]; maps: MindMap[]; stats?: DashboardStats; settings?: WorkspaceSettings; canManage: boolean; libraryFilter: LibraryFilter; setLibraryFilter: (filter: LibraryFilter) => void; onNavigate: (page: Page) => void; onDelete: (id: string) => void; onShare: () => void; onEdit: (note: Note) => void; onOpenMap: (mindMap: MindMap) => void; onUpdateSettings?: (patch: UpdateSettingsInput) => void; onCreate?: () => void; onCreateMap?: () => void; toast: string }) {
  const [isScrolling, setIsScrolling] = useState(false)
  const scrollTimer = useRef<number | null>(null)
  useEffect(() => () => { if (scrollTimer.current !== null) window.clearTimeout(scrollTimer.current) }, [])
  const handleScroll = () => {
    if (!canManage) return
    setIsScrolling(true)
    if (scrollTimer.current !== null) window.clearTimeout(scrollTimer.current)
    scrollTimer.current = window.setTimeout(() => { setIsScrolling(false); scrollTimer.current = null }, 300)
  }
  const createLabel = activePage === 'Library' && libraryFilter === 'maps' ? 'New map' : 'New note'
  return <main className={`workspace-main${canManage && isScrolling ? ' is-scrolling' : ''}`} onScroll={canManage ? handleScroll : undefined}><PageHeader activePage={activePage} onCreate={onCreate} onCreateMap={onCreateMap} createLabel={createLabel} /><PageBody activePage={activePage} query={query} notes={notes} maps={maps} stats={stats} settings={settings} canManage={canManage} libraryFilter={libraryFilter} setLibraryFilter={setLibraryFilter} onNavigate={onNavigate} onDelete={onDelete} onShare={onShare} onEdit={onEdit} onOpenMap={onOpenMap} onUpdateSettings={onUpdateSettings} />{toast && <div className="share-toast" role="status" aria-live="polite">{toast}</div>}</main>
}

function App({ userSlot }: { userSlot?: ReactNode }) {
  const apiClient = useOptionalApiClient()
  const activePage = useUiStore((state) => state.activePage)
  const setActivePage = useUiStore((state) => state.navigate)
  const query = useUiStore((state) => state.searchQuery)
  const libraryFilter = useUiStore((state) => state.libraryFilter)
  const setLibraryFilter = useUiStore((state) => state.setLibraryFilter)
  const activeNoteId = useUiStore((state) => state.activeNoteId)
  const setActiveNoteId = useUiStore((state) => state.setActiveNoteId)
  const editingMapId = useUiStore((state) => state.editingMapId)
  const setEditingMapId = useUiStore((state) => state.setEditingMapId)

  const notesQuery = useNotesQuery()
  const mapsQuery = useMindMapsQuery()
  const dashboardQuery = useDashboardQuery()
  const settingsQuery = useSettingsQuery()

  const createNoteMutation = useCreateNoteMutation()
  const updateNoteMutation = useUpdateNoteMutation()
  const deleteNoteMutation = useDeleteNoteMutation()
  const saveMapMutation = useSaveMindMapMutation()
  const updateSettingsMutation = useUpdateSettingsMutation()

  const [localNotes, setLocalNotes] = useState<Note[]>(() => readSessionJson(LOCAL_NOTES_SESSION_KEY, isNoteArray) ?? initialNotes)
  const [localMaps, setLocalMaps] = useState<MindMap[]>(() => readSessionJson(LOCAL_MAPS_SESSION_KEY, isMindMapArray) ?? initialMaps)
  const [initialMapSession] = useState(() => readMapDraftSession())
  const [editingMap, setEditingMap] = useState<MindMap | null>(() => {
    const storedMapId = useUiStore.getState().editingMapId
    if (!storedMapId || !initialMapSession) return null
    return initialMapSession.mindMap.id === storedMapId ? initialMapSession.mindMap : null
  })
  const [editingMapIsNew, setEditingMapIsNew] = useState(() => {
    const storedMapId = useUiStore.getState().editingMapId
    if (!storedMapId || !initialMapSession) return false
    return initialMapSession.mindMap.id === storedMapId ? initialMapSession.isNew : false
  })
  const [toast, setToast] = useState('')
  useEffect(() => { if (!toast) return; const timeout = window.setTimeout(() => setToast(''), 2200); return () => window.clearTimeout(timeout) }, [toast])

  useEffect(() => {
    if (apiClient) return
    writeSessionJson(LOCAL_NOTES_SESSION_KEY, localNotes)
  }, [apiClient, localNotes])

  useEffect(() => {
    if (apiClient) return
    writeSessionJson(LOCAL_MAPS_SESSION_KEY, localMaps)
  }, [apiClient, localMaps])

  const visibleNotes = useMemo(
    () => (apiClient ? (notesQuery.data?.notes ?? []) : localNotes),
    [apiClient, localNotes, notesQuery.data?.notes],
  )
  const visibleMaps = useMemo(
    () => (apiClient ? (mapsQuery.data ?? []) : localMaps),
    [apiClient, localMaps, mapsQuery.data],
  )

  const resolvedEditingMap = useMemo(() => {
    if (!editingMapId) return null
    if (editingMap && editingMap.id === editingMapId) return editingMap
    return visibleMaps.find((map) => map.id === editingMapId) ?? null
  }, [editingMap, editingMapId, visibleMaps])

  useEffect(() => {
    if (!editingMapId || editingMapIsNew) return
    const mapsLoaded = apiClient ? mapsQuery.isSuccess : true
    if (!mapsLoaded) return
    if (editingMap?.id === editingMapId) return
    if (!visibleMaps.some((map) => map.id === editingMapId)) {
      clearMapDraftSession()
      setEditingMapId(null)
    }
  }, [apiClient, editingMap, editingMapId, editingMapIsNew, mapsQuery.isSuccess, setEditingMapId, visibleMaps])

  useEffect(() => {
    if (!apiClient || !notesQuery.isSuccess || !activeNoteId) return
    const existsOnServer = (notesQuery.data?.notes ?? []).some((note) => note.id === activeNoteId)
    if (!existsOnServer) setActiveNoteId(null)
  }, [activeNoteId, apiClient, notesQuery.data, notesQuery.isSuccess, setActiveNoteId])

  const onDelete = (id: string) => {
    if (apiClient) {
      deleteNoteMutation.mutate(id, {
        onError: () => setToast('Unable to delete note'),
      })
      return
    }
    setLocalNotes((existing) => existing.filter((note) => note.id !== id))
  }

  const onSave = async (note: Note) => {
    if (apiClient) {
      try {
        await createNoteMutation.mutateAsync({
          folder: categoryToFolder(note.category),
          title: note.title,
          body: note.body,
          scheduledFor: note.scheduledFor,
        })
      } catch (error) {
        setToast('Unable to save note')
        throw error
      }
      return
    }
    setLocalNotes((existing) => [note, ...existing])
  }

  const onUpdate = async (note: Note) => {
    if (apiClient) {
      try {
        await updateNoteMutation.mutateAsync({
          id: note.id,
          title: note.title,
          body: note.body,
          scheduledFor: note.scheduledFor,
        })
      } catch (error) {
        setToast('Unable to update note')
        throw error
      }
      return
    }
    setLocalNotes((existing) => existing.map((current) => current.id === note.id ? note : current))
  }

  const openNewMap = () => {
    const newMap: MindMap = { id: `map-${Date.now()}`, title: 'Untitled map', updatedAt: Date.now(), elements: [], appState: { viewBackgroundColor: '#ffffff' }, files: {} }
    setActivePage('Library')
    setLibraryFilter('maps')
    setEditingMapIsNew(true)
    setEditingMapId(newMap.id)
    setEditingMap(newMap)
    writeMapDraftSession(newMap, true)
  }
  const openExistingMap = (mindMap: MindMap) => {
    setEditingMapIsNew(false)
    setEditingMapId(mindMap.id)
    setEditingMap(mindMap)
    writeMapDraftSession(mindMap, false)
  }
  const closeMapEditor = () => {
    clearMapDraftSession()
    setEditingMapId(null)
    setEditingMapIsNew(false)
    setEditingMap(null)
    setActivePage('Library')
    setLibraryFilter('maps')
  }
  const saveMap = (mindMap: MindMap) => {
    if (apiClient) {
      saveMapMutation.mutate(mindMap, {
        onError: () => setToast('Unable to save mind map'),
      })
      closeMapEditor()
      return
    }
    setLocalMaps((existing) => existing.some((map) => map.id === mindMap.id) ? existing.map((map) => map.id === mindMap.id ? mindMap : map) : [mindMap, ...existing])
    closeMapEditor()
  }

  const onUpdateSettings = apiClient
    ? (patch: UpdateSettingsInput) => {
        updateSettingsMutation.mutate(patch, {
          onError: () => setToast('Unable to save settings'),
        })
      }
    : undefined

  const renderLaptop = (openComposer: () => void, openNote: (note: Note) => void) => (
    <>
      {resolvedEditingMap
        ? <Suspense fallback={<main className="workspace-main map-editor-page"><section className="map-editor map-editor-loading">Loading whiteboard…</section></main>}><MapEditor key={resolvedEditingMap.id} mindMap={resolvedEditingMap} isNew={editingMapIsNew} onBack={closeMapEditor} onSave={saveMap} /></Suspense>
        : <WorkspaceContent activePage={activePage} query={query} notes={visibleNotes} maps={visibleMaps} stats={dashboardQuery.data?.stats} settings={settingsQuery.data} canManage libraryFilter={libraryFilter} setLibraryFilter={setLibraryFilter} onNavigate={setActivePage} onDelete={onDelete} onShare={() => setToast('Share link copied')} onEdit={openNote} onOpenMap={openExistingMap} onUpdateSettings={onUpdateSettings} onCreate={openComposer} onCreateMap={openNewMap} toast={toast} />}
      <CommandPalette notes={visibleNotes} onSelectNote={openNote} onCreateNote={openComposer} />
    </>
  )

  return (
    <AppShell noteCount={visibleNotes.length} userSlot={userSlot}>
      <NoteComposer notes={visibleNotes} notesReady={apiClient ? notesQuery.isSuccess : true} onSave={onSave} onUpdate={onUpdate}>{renderLaptop}</NoteComposer>
    </AppShell>
  )
}

export default App
