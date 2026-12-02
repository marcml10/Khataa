import type { AppState } from '@excalidraw/excalidraw/types'
import type { MindMap } from '../../pages/types.ts'
import { readSessionJson, removeSessionItem, writeSessionJson } from './sessionStorage.ts'

export const MAP_DRAFT_SESSION_KEY = 'khataa:map-draft:v1'

export interface MapDraftSession {
  mindMap: MindMap
  isNew: boolean
}

/**
 * Excalidraw keeps a Map instance in `appState.collaborators` that breaks JSON
 * round-tripping; strip it before serializing or rehydrating initialData.
 */
export function sanitizeMapAppState(appState: Partial<AppState> | undefined): Partial<AppState> {
  if (!appState || typeof appState !== 'object') return {}
  const rest = { ...appState }
  delete rest.collaborators
  return rest
}

export function sanitizeMindMapForSession(mindMap: MindMap): MindMap {
  return {
    ...mindMap,
    appState: sanitizeMapAppState(mindMap.appState),
  }
}

export function isMindMapRecord(value: unknown): value is MindMap {
  if (!value || typeof value !== 'object') return false
  const record = value as Partial<MindMap>
  return (
    typeof record.id === 'string' &&
    record.id.length > 0 &&
    typeof record.title === 'string' &&
    typeof record.updatedAt === 'number' &&
    Number.isFinite(record.updatedAt) &&
    Array.isArray(record.elements) &&
    Boolean(record.appState && typeof record.appState === 'object') &&
    Boolean(record.files && typeof record.files === 'object') &&
    (record.thumbnail === undefined || typeof record.thumbnail === 'string')
  )
}

function isMapDraftSession(value: unknown): value is MapDraftSession {
  if (!value || typeof value !== 'object') return false
  const draft = value as Partial<MapDraftSession>
  return typeof draft.isNew === 'boolean' && isMindMapRecord(draft.mindMap)
}

export function readMapDraftSession(): MapDraftSession | null {
  const draft = readSessionJson(MAP_DRAFT_SESSION_KEY, isMapDraftSession)
  if (!draft) return null
  return {
    isNew: draft.isNew,
    mindMap: sanitizeMindMapForSession(draft.mindMap),
  }
}

export function writeMapDraftSession(mindMap: MindMap, isNew: boolean): boolean {
  const sanitized = sanitizeMindMapForSession(mindMap)
  if (writeSessionJson(MAP_DRAFT_SESSION_KEY, { mindMap: sanitized, isNew })) return true
  // Fallback when embedded binary files exceed sessionStorage quota.
  return writeSessionJson(MAP_DRAFT_SESSION_KEY, {
    mindMap: { ...sanitized, files: {} },
    isNew,
  })
}

export function clearMapDraftSession(): void {
  removeSessionItem(MAP_DRAFT_SESSION_KEY)
}
