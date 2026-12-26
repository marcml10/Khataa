import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import type { AppState, BinaryFiles } from '@excalidraw/excalidraw/types'

export type Page = 'Home' | 'Notes' | 'Mindmaps' | 'Journal' | 'Vault'
export type NavProps = { activePage: Page; onNavigate: (page: Page) => void }
export type LibraryFilter = 'all' | 'notes' | 'maps'
export type JournalFilter = 'all' | 'encrypted' | 'unlocked'
export type NoteFolder = 'Personal' | 'Workspace' | 'Reading list'

export type Note = {
  id: string
  updatedAt: number
  title: string
  category: string
  date: string
  color: string
  excerpt: string
  body: string
  tags?: string[]
  syncedMap?: boolean
  scheduledFor?: string | null
}

export type MindMapKind = 'standalone' | 'synced'

export type MindMap = {
  id: string
  title: string
  updatedAt: number
  kind?: MindMapKind
  sourceNoteId?: string
  elements: ExcalidrawElement[]
  appState: Partial<AppState>
  files: BinaryFiles
  thumbnail?: string
}

export type EncryptedBlob = {
  iv: string
  salt: string
  ciphertext: string
  algorithm: 'AES-256-GCM'
  kdf: 'PBKDF2-SHA256'
  iterations: number
}

export type JournalEntry = {
  id: string
  title: string
  createdAt: string
  updatedAt: string
  encrypted: boolean
  encryptedPayload?: EncryptedBlob
  plainBody?: string
  keyFingerprint: string
}

export type AutoLockMinutes = 5 | 15 | 60

export type VaultSettings = {
  autoLockMinutes: AutoLockMinutes
  encryptByDefault: boolean
  hideEncryptedTitles: boolean
  keyFingerprint: string
  recoveryPhraseVerified: boolean
  displayName: string
  email: string
}
