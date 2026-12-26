import { Excalidraw, exportToBlob, getNonDeletedElements } from '@excalidraw/excalidraw'
import '@excalidraw/excalidraw/index.css'
import type { OrderedExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import type { AppState, BinaryFiles } from '@excalidraw/excalidraw/types'
import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { sanitizeMapAppState, writeMapDraftSession } from '../client/lib/mapDraft.ts'
import { useUiStore } from '../client/store/uiStore.ts'
import { AccentMonoBadge, TagBadge } from '../components/khataa/Badge.tsx'
import { DangerButton, PrimaryButton, SecondaryButton } from '../components/khataa/Button.tsx'
import { Icon } from '../components/khataa/Icon.tsx'
import { TextField } from '../components/khataa/Input.tsx'
import type { MindMap, Note } from './types.ts'

export interface MindmapsViewProps {
  maps: readonly MindMap[]
  notes: readonly Note[]
  onCreateMap: () => void
  onUpdateMap: (mindMap: MindMap) => void
  onDeleteMap: (id: string) => void
  onOpenNote: (note: Note) => void
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () =>
      typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Unable to read preview'))
    reader.onerror = () => reject(reader.error ?? new Error('Unable to read preview'))
    reader.readAsDataURL(blob)
  })
}

export default function MindmapsView({
  maps,
  notes,
  onCreateMap,
  onUpdateMap,
  onDeleteMap,
  onOpenNote,
}: MindmapsViewProps) {
  const editingMapId = useUiStore((state) => state.editingMapId)
  const setEditingMapId = useUiStore((state) => state.setEditingMapId)

  const [confirmDelete, setConfirmDelete] = useState(false)
  const [summaryDraft, setSummaryDraft] = useState('Relative position on a 2D canvas speeds recall of abstract research themes.')
  const [saveMessage, setSaveMessage] = useState('')

  const activeMap = useMemo(
    () => maps.find((map) => map.id === editingMapId) ?? maps[0] ?? null,
    [editingMapId, maps],
  )

  const standaloneMaps = useMemo(
    () => maps.filter((map) => (map.kind ?? 'standalone') === 'standalone'),
    [maps],
  )
  const syncedMaps = useMemo(
    () => maps.filter((map) => map.kind === 'synced'),
    [maps],
  )

  const sceneRef = useRef<{
    elements: MindMap['elements']
    appState: MindMap['appState']
    files: MindMap['files']
  }>({
    elements: activeMap?.elements ?? [],
    appState: sanitizeMapAppState(activeMap?.appState ?? { viewBackgroundColor: '#F8F5FF' }),
    files: activeMap?.files ?? {},
  })
  const draftTimerRef = useRef<number | null>(null)

  useEffect(() => {
    if (!activeMap) return
    sceneRef.current = {
      elements: activeMap.elements,
      appState: sanitizeMapAppState(activeMap.appState),
      files: activeMap.files,
    }
  }, [activeMap])

  useEffect(() => {
    return () => {
      if (draftTimerRef.current !== null) window.clearTimeout(draftTimerRef.current)
    }
  }, [])

  const initialData = useMemo(
    () =>
      activeMap
        ? {
            elements: activeMap.elements,
            appState: sanitizeMapAppState(activeMap.appState),
            files: activeMap.files,
          }
        : undefined,
    [activeMap],
  )

  const handleChange = useCallback(
    (elements: readonly OrderedExcalidrawElement[], appState: AppState, files: BinaryFiles) => {
      if (!activeMap) return
      const sanitized = sanitizeMapAppState(appState)
      sceneRef.current = { elements: [...elements], appState: sanitized, files }
      if (draftTimerRef.current !== null) window.clearTimeout(draftTimerRef.current)
      draftTimerRef.current = window.setTimeout(() => {
        draftTimerRef.current = null
        writeMapDraftSession(
          {
            ...activeMap,
            updatedAt: Date.now(),
            elements: sceneRef.current.elements,
            appState: sceneRef.current.appState,
            files: sceneRef.current.files,
          },
          false,
        )
      }, 300)
    },
    [activeMap],
  )

  const handleSaveSnapshot = async () => {
    if (!activeMap) return
    const scene = sceneRef.current
    let thumbnail = activeMap.thumbnail
    try {
      const blob = await exportToBlob({
        elements: getNonDeletedElements(scene.elements),
        appState: scene.appState,
        files: scene.files,
        mimeType: 'image/png',
        maxWidthOrHeight: 480,
        exportPadding: 16,
      })
      thumbnail = await blobToDataUrl(blob)
    } catch {
      // Preserve existing thumbnail when browser canvas export is unavailable.
    }
    onUpdateMap({
      ...activeMap,
      updatedAt: Date.now(),
      elements: scene.elements,
      appState: scene.appState,
      files: scene.files,
      thumbnail,
    })
    setSaveMessage('Snapshot saved')
    window.setTimeout(() => setSaveMessage(''), 2000)
  }

  const linkedNote = activeMap?.sourceNoteId
    ? notes.find((note) => note.id === activeMap.sourceNoteId) ?? null
    : null

  const activeNodeCount = activeMap
    ? activeMap.elements.filter((el) => !el.isDeleted).length
    : 0

  const renderMapListItem = (map: MindMap) => {
    const selected = activeMap?.id === map.id
    const count = map.elements.filter((el) => !el.isDeleted).length
    return (
      <button
        key={map.id}
        type="button"
        aria-current={selected ? 'true' : undefined}
        onClick={() => {
          setConfirmDelete(false)
          startTransition(() => setEditingMapId(map.id))
        }}
        className={`flex w-full flex-col gap-1 rounded border p-2.5 text-left transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
          selected
            ? map.kind === 'synced'
              ? 'border-tertiary bg-surface-container-lowest'
              : 'border-primary bg-surface-container-lowest'
            : 'border-outline-variant bg-surface-container-lowest/70 hover:bg-surface-container'
        }`}
      >
        <span className="truncate text-label-lg text-on-surface">{map.title || 'Untitled map'}</span>
        <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
          {count} nodes · {map.kind === 'synced' ? 'Live sync' : 'Standalone'}
        </span>
      </button>
    )
  }

  return (
    <div className="flex min-h-0 flex-1">
      {/* Left rail (w-64) */}
      <aside className="flex w-64 shrink-0 flex-col gap-5 border-r border-outline-variant bg-surface-container-low p-4 overflow-y-auto">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-headline-md text-on-surface">Mindmaps</h2>
          <PrimaryButton onClick={onCreateMap} className="px-2.5 py-1.5 text-label-sm">
            <Icon name="add" size={16} />
            <span>New map</span>
          </PrimaryButton>
        </div>

        <div className="flex flex-col gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-on-surface-variant">
            Standalone Excalidraw
          </span>
          {standaloneMaps.map(renderMapListItem)}
          {standaloneMaps.length === 0 && (
            <p className="text-label-sm text-on-surface-variant">No standalone maps yet.</p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-on-surface-variant">
            Synced from Notes
          </span>
          {syncedMaps.map(renderMapListItem)}
          {syncedMaps.length === 0 && (
            <p className="text-label-sm text-on-surface-variant">Open a note map to sync.</p>
          )}
        </div>
      </aside>

      {/* Center canvas stage */}
      <main className="flex min-w-0 flex-1 flex-col bg-surface">
        {activeMap ? (
          <>
            <div className="flex items-center justify-between gap-4 border-b border-outline-variant bg-surface-container-lowest px-5 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <h1 className="truncate font-display text-headline-md text-on-surface">
                  {activeMap.title || 'Untitled map'}
                </h1>
                <TagBadge>
                  Excalidraw · {activeMap.kind === 'synced' ? 'Live sync' : 'Standalone'}
                </TagBadge>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {saveMessage && (
                  <span role="status" aria-live="polite" className="text-label-sm text-primary">
                    {saveMessage}
                  </span>
                )}
                <PrimaryButton onClick={() => void handleSaveSnapshot()} className="px-3 py-1.5 text-label-sm">
                  <Icon name="save" size={16} />
                  <span>Save map</span>
                </PrimaryButton>
                {confirmDelete ? (
                  <>
                    <DangerButton
                      className="px-2.5 py-1.5 text-label-sm"
                      onClick={() => {
                        setConfirmDelete(false)
                        onDeleteMap(activeMap.id)
                      }}
                    >
                      Confirm delete
                    </DangerButton>
                    <SecondaryButton
                      className="px-2.5 py-1.5 text-label-sm"
                      onClick={() => setConfirmDelete(false)}
                    >
                      Cancel
                    </SecondaryButton>
                  </>
                ) : (
                  <SecondaryButton
                    className="px-3 py-1.5 text-label-sm text-error"
                    onClick={() => setConfirmDelete(true)}
                  >
                    Delete
                  </SecondaryButton>
                )}
              </div>
            </div>

            <div className="dotted-canvas excalidraw-host relative min-h-[560px] flex-1">
              <Excalidraw key={activeMap.id} initialData={initialData} onChange={handleChange} />
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <h1 className="font-display text-headline-md text-on-surface">No mindmap selected</h1>
            <p className="max-w-sm text-body-md text-on-surface-variant">
              Create a standalone Excalidraw canvas to map ideas spatially.
            </p>
            <PrimaryButton onClick={onCreateMap}>
              <Icon name="add" size={18} />
              <span>New map</span>
            </PrimaryButton>
          </div>
        )}
      </main>

      {/* Right node inspector (w-72) */}
      <aside className="flex w-72 shrink-0 flex-col gap-5 border-l border-outline-variant bg-surface-container-low p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-headline-md text-on-surface">Node inspector</h2>
          <AccentMonoBadge tone={activeMap?.kind === 'synced' ? 'tertiary' : 'primary'}>
            Selected
          </AccentMonoBadge>
        </div>

        {activeMap ? (
          <div className="flex flex-col gap-4">
            <TextField
              label="Title"
              value={activeMap.title}
              onChange={(event) =>
                onUpdateMap({ ...activeMap, title: event.target.value, updatedAt: Date.now() })
              }
              placeholder="Untitled map…"
            />

            <label className="flex flex-col gap-1">
              <span className="text-label-sm text-on-surface">Summary</span>
              <textarea
                rows={4}
                value={summaryDraft}
                onChange={(event) => setSummaryDraft(event.target.value)}
                className="w-full resize-none rounded-[6px] border border-outline-variant bg-surface-container-lowest p-3 text-body-md text-on-surface focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </label>

            <div className="rounded border border-outline-variant bg-surface-container-lowest p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between text-label-sm">
                <span className="text-on-surface-variant">Mode</span>
                <span className="font-mono text-mono-sm text-on-surface">
                  {activeMap.kind === 'synced' ? 'Live sync' : 'Standalone'}
                </span>
              </div>
              <div className="flex items-center justify-between text-label-sm">
                <span className="text-on-surface-variant">Elements</span>
                <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                  {activeNodeCount}
                </span>
              </div>
              <div className="flex items-center justify-between text-label-sm">
                <span className="text-on-surface-variant">Canvas</span>
                <span className="font-mono text-mono-sm text-on-surface tabular-nums">100%</span>
              </div>
            </div>

            {linkedNote && (
              <SecondaryButton onClick={() => onOpenNote(linkedNote)} className="w-full">
                <Icon name="description" size={16} />
                <span>Open linked note</span>
              </SecondaryButton>
            )}
          </div>
        ) : (
          <p className="text-body-md text-on-surface-variant">
            Select or create a mindmap to inspect its properties.
          </p>
        )}
      </aside>
    </div>
  )
}
