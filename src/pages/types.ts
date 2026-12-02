import type { AppState, BinaryFiles } from '@excalidraw/excalidraw/types'
import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'

export type Page = 'Home' | 'Library' | 'Calendar' | 'Dashboard' | 'Settings'
export type NavProps = { activePage: Page; onNavigate: (page: Page) => void }
export type LibraryFilter = 'all' | 'notes' | 'maps'
export type Note = { id: string; updatedAt: number; title: string; category: string; date: string; color: string; excerpt: string; body: string; scheduledFor?: string | null }
export type NoteFolder = 'Personal' | 'Workspace' | 'Reading list'
export type MindMap = { id: string; title: string; updatedAt: number; elements: ExcalidrawElement[]; appState: Partial<AppState>; files: BinaryFiles; thumbnail?: string }
