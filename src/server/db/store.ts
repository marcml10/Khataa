import { and, desc, eq } from 'drizzle-orm'
import type {
  CreateNoteInput,
  Folder,
  MindMap,
  MindMapId,
  Note,
  NoteId,
  SaveMindMapInput,
  UpdateNoteInput,
  UpdateSettingsInput,
  WorkspaceId,
  WorkspaceSettings,
} from '../../shared/contracts.ts'
import { deriveExcerpt } from '../../shared/selectors.ts'
import type { Database } from './client.ts'
import { folders, mindMaps, notes, workspaces, workspaceSettings } from './schema.ts'
import type { DefaultFolderSeed, WorkspaceStore } from '../types.ts'

const DEFAULT_FOLDERS: readonly DefaultFolderSeed[] = [
  { slug: 'personal', name: 'Personal' },
  { slug: 'workspace', name: 'Workspace' },
  { slug: 'reading', name: 'Reading list' },
]

function toNote(
  row: typeof notes.$inferSelect,
  folderSlug: Folder['slug'],
): Note {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    folderId: row.folderId,
    folderSlug,
    title: row.title,
    body: row.body,
    excerpt: row.excerpt,
    color: row.color,
    scheduledFor: row.scheduledFor,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

function toMindMap(row: typeof mindMaps.$inferSelect): MindMap {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    title: row.title,
    elements: row.elements,
    appState: row.appState,
    files: row.files,
    thumbnail: row.thumbnail,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export function createDrizzleStore(db: Database): WorkspaceStore {
  return {
    async ensureWorkspace(clerkUserId: string): Promise<WorkspaceId> {
      const insertedWorkspaces = await db
        .insert(workspaces)
        .values({ clerkUserId, name: 'Personal workspace' })
        .onConflictDoNothing({ target: workspaces.clerkUserId })
        .returning({ id: workspaces.id })

      const isNewWorkspace = insertedWorkspaces.length > 0

      const [workspace] = isNewWorkspace
        ? insertedWorkspaces
        : await db
            .select()
            .from(workspaces)
            .where(eq(workspaces.clerkUserId, clerkUserId))
            .limit(1)

      if (!workspace) {
        throw new Error('Failed to provision workspace')
      }

      await db
        .insert(folders)
        .values(
          DEFAULT_FOLDERS.map((folder) => ({
            workspaceId: workspace.id,
            slug: folder.slug,
            name: folder.name,
          })),
        )
        .onConflictDoNothing({ target: [folders.workspaceId, folders.slug] })

      await db
        .insert(workspaceSettings)
        .values({
          workspaceId: workspace.id,
          displayName: 'Alex Morgan',
          email: 'alex@example.com',
          appearance: 'light',
          defaultNoteView: 'comfortable',
          dailyReminder: false,
        })
        .onConflictDoNothing({ target: workspaceSettings.workspaceId })

      if (isNewWorkspace) {
        const workspaceFolders = await db
          .select()
          .from(folders)
          .where(eq(folders.workspaceId, workspace.id))

        const folderBySlug = new Map(workspaceFolders.map((folder) => [folder.slug, folder.id]))
        const personalId = folderBySlug.get('personal')
        const workspaceFolderId = folderBySlug.get('workspace')
        const readingId = folderBySlug.get('reading')

        if (personalId && workspaceFolderId && readingId) {
          const now = Date.now()
          const starterNotes = [
            {
              workspaceId: workspace.id,
              folderId: personalId,
              title: 'A quieter kind of productivity',
              body: 'Make room for the work that matters. A few thoughts on slowing down, finding focus, and building a rhythm that lasts.',
              color: 'lavender' as const,
              offsetMs: 0,
            },
            {
              workspaceId: workspace.id,
              folderId: workspaceFolderId,
              title: 'Ideas for the next chapter',
              body: 'A collection of directions to explore, questions to ask, and little sparks worth following.',
              color: 'peach' as const,
              offsetMs: 60_000,
            },
            {
              workspaceId: workspace.id,
              folderId: readingId,
              title: 'Reading list · autumn',
              body: 'Books and essays to spend a slow Sunday with. Start with the ones that make you curious.',
              color: 'mint' as const,
              offsetMs: 120_000,
            },
          ]

          await db.insert(notes).values(
            starterNotes.map((item) => {
              const iso = new Date(now - item.offsetMs).toISOString()
              return {
                workspaceId: item.workspaceId,
                folderId: item.folderId,
                title: item.title,
                body: item.body,
                excerpt: deriveExcerpt(item.body),
                color: item.color,
                scheduledFor: null,
                createdAt: iso,
                updatedAt: iso,
              }
            }),
          )

          const mapIso = new Date(now).toISOString()
          await db.insert(mindMaps).values({
            workspaceId: workspace.id,
            title: 'Next chapter',
            elements: [],
            appState: { viewBackgroundColor: '#ffffff' },
            files: {},
            thumbnail: null,
            createdAt: mapIso,
            updatedAt: mapIso,
          })
        }
      }

      return workspace.id
    },

    async listFolders(workspaceId: WorkspaceId): Promise<Folder[]> {
      return db
        .select()
        .from(folders)
        .where(eq(folders.workspaceId, workspaceId))
    },

    async listNotes(workspaceId: WorkspaceId): Promise<Note[]> {
      const rows = await db
        .select({
          note: notes,
          folderSlug: folders.slug,
        })
        .from(notes)
        .innerJoin(folders, eq(notes.folderId, folders.id))
        .where(eq(notes.workspaceId, workspaceId))
        .orderBy(desc(notes.updatedAt))

      return rows.map((row) => toNote(row.note, row.folderSlug))
    },

    async createNote(workspaceId: WorkspaceId, input: CreateNoteInput): Promise<Note | null> {
      const [folder] = await db
        .select()
        .from(folders)
        .where(and(eq(folders.id, input.folderId), eq(folders.workspaceId, workspaceId)))
        .limit(1)

      if (!folder) return null

      const now = new Date().toISOString()
      const [created] = await db
        .insert(notes)
        .values({
          workspaceId,
          folderId: folder.id,
          title: input.title,
          body: input.body,
          excerpt: deriveExcerpt(input.body),
          color: input.color,
          scheduledFor: input.scheduledFor ?? null,
          createdAt: now,
          updatedAt: now,
        })
        .returning()

      return created ? toNote(created, folder.slug) : null
    },

    async updateNote(
      workspaceId: WorkspaceId,
      noteId: NoteId,
      input: UpdateNoteInput,
    ): Promise<Note | null> {
      const [existing] = await db
        .select()
        .from(notes)
        .where(and(eq(notes.id, noteId), eq(notes.workspaceId, workspaceId)))
        .limit(1)

      if (!existing) return null

      const targetFolderId = input.folderId ?? existing.folderId
      const [folder] = await db
        .select()
        .from(folders)
        .where(and(eq(folders.id, targetFolderId), eq(folders.workspaceId, workspaceId)))
        .limit(1)

      if (!folder) return null

      const nextBody = input.body ?? existing.body
      const [updated] = await db
        .update(notes)
        .set({
          folderId: folder.id,
          title: input.title ?? existing.title,
          body: nextBody,
          excerpt: deriveExcerpt(nextBody),
          color: input.color ?? existing.color,
          scheduledFor:
            input.scheduledFor !== undefined ? input.scheduledFor : existing.scheduledFor,
          updatedAt: new Date().toISOString(),
        })
        .where(and(eq(notes.id, noteId), eq(notes.workspaceId, workspaceId)))
        .returning()

      return updated ? toNote(updated, folder.slug) : null
    },

    async deleteNote(workspaceId: WorkspaceId, noteId: NoteId): Promise<boolean> {
      const deleted = await db
        .delete(notes)
        .where(and(eq(notes.id, noteId), eq(notes.workspaceId, workspaceId)))
        .returning({ id: notes.id })

      return deleted.length > 0
    },

    async listMindMaps(workspaceId: WorkspaceId): Promise<MindMap[]> {
      const rows = await db
        .select()
        .from(mindMaps)
        .where(eq(mindMaps.workspaceId, workspaceId))
        .orderBy(desc(mindMaps.updatedAt))

      return rows.map(toMindMap)
    },

    async saveMindMap(workspaceId: WorkspaceId, input: SaveMindMapInput): Promise<MindMap | null> {
      const now = new Date().toISOString()

      if (input.id) {
        const [updated] = await db
          .update(mindMaps)
          .set({
            title: input.title,
            elements: input.elements,
            appState: input.appState,
            files: input.files,
            thumbnail: input.thumbnail ?? null,
            updatedAt: now,
          })
          .where(and(eq(mindMaps.id, input.id), eq(mindMaps.workspaceId, workspaceId)))
          .returning()

        return updated ? toMindMap(updated) : null
      }

      const [created] = await db
        .insert(mindMaps)
        .values({
          workspaceId,
          title: input.title,
          elements: input.elements,
          appState: input.appState,
          files: input.files,
          thumbnail: input.thumbnail ?? null,
          createdAt: now,
          updatedAt: now,
        })
        .returning()

      return created ? toMindMap(created) : null
    },

    async deleteMindMap(workspaceId: WorkspaceId, mapId: MindMapId): Promise<boolean> {
      const deleted = await db
        .delete(mindMaps)
        .where(and(eq(mindMaps.id, mapId), eq(mindMaps.workspaceId, workspaceId)))
        .returning({ id: mindMaps.id })

      return deleted.length > 0
    },

    async getSettings(workspaceId: WorkspaceId): Promise<WorkspaceSettings> {
      const [settings] = await db
        .select()
        .from(workspaceSettings)
        .where(eq(workspaceSettings.workspaceId, workspaceId))
        .limit(1)

      if (!settings) {
        throw new Error('Workspace settings missing')
      }
      return settings
    },

    async updateSettings(
      workspaceId: WorkspaceId,
      input: UpdateSettingsInput,
    ): Promise<WorkspaceSettings> {
      const current = await this.getSettings(workspaceId)
      const [updated] = await db
        .update(workspaceSettings)
        .set({
          displayName: input.displayName ?? current.displayName,
          appearance: input.appearance ?? current.appearance,
          defaultNoteView: input.defaultNoteView ?? current.defaultNoteView,
          dailyReminder: input.dailyReminder ?? current.dailyReminder,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(workspaceSettings.workspaceId, workspaceId))
        .returning()

      if (!updated) {
        throw new Error('Workspace settings missing')
      }
      return updated
    },
  }
}
