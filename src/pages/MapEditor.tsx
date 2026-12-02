import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Excalidraw, exportToBlob, getNonDeletedElements } from '@excalidraw/excalidraw'
import '@excalidraw/excalidraw/index.css'
import type { OrderedExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import type { AppState, BinaryFiles } from '@excalidraw/excalidraw/types'
import { sanitizeMapAppState, writeMapDraftSession } from '../client/lib/mapDraft.ts'
import type { MindMap } from './types'

function blobToDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Unable to read map preview'))
    reader.onerror = () => reject(reader.error ?? new Error('Unable to read map preview'))
    reader.readAsDataURL(blob)
  })
}

export default function MapEditor({ mindMap, isNew = false, onBack, onSave }: { mindMap: MindMap; isNew?: boolean; onBack: () => void; onSave: (mindMap: MindMap) => void }) {
  const [title, setTitle] = useState(mindMap.title)
  const titleRef = useRef(mindMap.title)
  const sceneRef = useRef({ elements: mindMap.elements, appState: sanitizeMapAppState(mindMap.appState), files: mindMap.files })
  const draftTimerRef = useRef<number | null>(null)
  const initialData = useMemo(() => ({ elements: mindMap.elements, appState: sanitizeMapAppState(mindMap.appState), files: mindMap.files }), [mindMap])

  const flushDraft = useCallback(() => {
    if (draftTimerRef.current !== null) {
      window.clearTimeout(draftTimerRef.current)
      draftTimerRef.current = null
    }
    writeMapDraftSession(
      {
        ...mindMap,
        title: titleRef.current,
        updatedAt: Date.now(),
        elements: sceneRef.current.elements,
        appState: sceneRef.current.appState,
        files: sceneRef.current.files,
      },
      isNew,
    )
  }, [isNew, mindMap])

  const scheduleDraftSave = useCallback(() => {
    if (draftTimerRef.current !== null) window.clearTimeout(draftTimerRef.current)
    draftTimerRef.current = window.setTimeout(() => {
      draftTimerRef.current = null
      flushDraft()
    }, 300)
  }, [flushDraft])

  useEffect(() => {
    window.addEventListener('pagehide', flushDraft)
    return () => {
      window.removeEventListener('pagehide', flushDraft)
      if (draftTimerRef.current !== null) {
        window.clearTimeout(draftTimerRef.current)
        draftTimerRef.current = null
      }
    }
  }, [flushDraft])

  const handleChange = useCallback((elements: readonly OrderedExcalidrawElement[], appState: AppState, files: BinaryFiles) => {
    sceneRef.current = { elements: [...elements], appState: sanitizeMapAppState(appState), files }
    scheduleDraftSave()
  }, [scheduleDraftSave])

  const handleTitleChange = (nextTitle: string) => {
    titleRef.current = nextTitle
    setTitle(nextTitle)
    scheduleDraftSave()
  }

  const handleBack = () => {
    if (draftTimerRef.current !== null) {
      window.clearTimeout(draftTimerRef.current)
      draftTimerRef.current = null
    }
    onBack()
  }

  const save = async () => {
    if (draftTimerRef.current !== null) {
      window.clearTimeout(draftTimerRef.current)
      draftTimerRef.current = null
    }
    const scene = sceneRef.current
    let thumbnail = mindMap.thumbnail
    try {
      const blob = await exportToBlob({ elements: getNonDeletedElements(scene.elements), appState: scene.appState, files: scene.files, mimeType: 'image/png', maxWidthOrHeight: 480, exportPadding: 16 })
      thumbnail = await blobToDataUrl(blob)
    } catch {
      // Keep the existing preview when the browser cannot export the scene.
    }
    onSave({ ...mindMap, title: title.trim() || 'Untitled map', updatedAt: Date.now(), ...scene, thumbnail })
  }
  return <main className="workspace-main map-editor-page"><section className="map-editor"><header className="map-editor-header"><button className="text-button" onClick={handleBack}>← Back</button><input aria-label="Mind map title" value={title} onChange={(event) => handleTitleChange(event.target.value)} placeholder="Untitled map"/><button className="primary-button" onClick={save}>Save map</button></header><div className="map-editor-canvas"><Excalidraw initialData={initialData} onChange={handleChange} /></div></section></main>
}
