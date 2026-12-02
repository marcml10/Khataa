import type { Context } from 'hono'
import type {
  CreateNoteInput,
  Folder,
  FolderId,
  MindMap,
  MindMapId,
  Note,
  NoteId,
  SaveMindMapInput,
  UpdateNoteInput,
  UpdateSettingsInput,
  WorkspaceId,
  WorkspaceSettings,
} from '../shared/contracts.ts'

export interface WorkerBindings {
  DATABASE_URL: string
  CLERK_SECRET_KEY: string
  CLERK_PUBLISHABLE_KEY?: string
}

export interface AuthContext {
  clerkUserId: string
  workspaceId: WorkspaceId
}

export interface WorkspaceStore {
  ensureWorkspace(clerkUserId: string): Promise<WorkspaceId>
  listFolders(workspaceId: WorkspaceId): Promise<Folder[]>
  listNotes(workspaceId: WorkspaceId): Promise<Note[]>
  createNote(workspaceId: WorkspaceId, input: CreateNoteInput): Promise<Note | null>
  updateNote(
    workspaceId: WorkspaceId,
    noteId: NoteId,
    input: UpdateNoteInput,
  ): Promise<Note | null>
  deleteNote(workspaceId: WorkspaceId, noteId: NoteId): Promise<boolean>
  listMindMaps(workspaceId: WorkspaceId): Promise<MindMap[]>
  saveMindMap(workspaceId: WorkspaceId, input: SaveMindMapInput): Promise<MindMap | null>
  deleteMindMap(workspaceId: WorkspaceId, mapId: MindMapId): Promise<boolean>
  getSettings(workspaceId: WorkspaceId): Promise<WorkspaceSettings>
  updateSettings(
    workspaceId: WorkspaceId,
    input: UpdateSettingsInput,
  ): Promise<WorkspaceSettings>
}

export interface ServerEnv {
  Bindings: WorkerBindings
  Variables: {
    authContext: AuthContext
    store: WorkspaceStore
  }
}

export type VerifyClerkUser = (c: Context<ServerEnv>) => Promise<string | null> | string | null

export interface AppDeps {
  createStore?: (c: Context<ServerEnv>) => WorkspaceStore
  verifyClerkUser?: VerifyClerkUser
}

export type DefaultFolderSeed = {
  slug: Folder['slug']
  name: string
  id?: FolderId
}
