import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Note as UiNote, NoteFolder } from '../../pages/types.ts'
import type {
  Folder,
  FolderId,
  FolderSlug,
  Note as ServerNote,
  NoteColor,
  NoteId,
} from '../../shared/contracts.ts'
import { deriveExcerpt } from '../../shared/selectors.ts'
import { useOptionalApiClient, type ApiClient } from '../api/client.ts'
import { queryKeys } from './keys.ts'

export interface NotesQueryData {
  notes: UiNote[]
  rawNotes: ServerNote[]
  folders: Folder[]
}

const SLUG_TO_CATEGORY: Record<FolderSlug, string> = {
  personal: 'PERSONAL',
  workspace: 'WORKSPACE',
  reading: 'READING',
}

const FOLDER_TO_SLUG: Record<NoteFolder, FolderSlug> = {
  Personal: 'personal',
  Workspace: 'workspace',
  'Reading list': 'reading',
}

const SLUG_TO_COLOR: Record<FolderSlug, NoteColor> = {
  personal: 'lavender',
  workspace: 'peach',
  reading: 'mint',
}

export function formatNoteDate(isoString: string, now: Date = new Date()): string {
  const parsed = new Date(isoString)
  if (Number.isNaN(parsed.getTime())) return 'Just now'

  const diffMs = now.getTime() - parsed.getTime()
  if (diffMs >= 0 && diffMs < 60_000) return 'Just now'

  const today = now.toISOString().slice(0, 10)
  const targetDay = parsed.toISOString().slice(0, 10)
  if (targetDay === today) {
    return `Today, ${parsed.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
  }

  const yesterday = new Date(now.getTime() - 86_400_000).toISOString().slice(0, 10)
  if (targetDay === yesterday) return 'Yesterday'

  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function toUiNote(note: ServerNote): UiNote {
  return {
    id: note.id,
    updatedAt: Date.parse(note.updatedAt) || Date.now(),
    title: note.title,
    category: SLUG_TO_CATEGORY[note.folderSlug],
    date: formatNoteDate(note.updatedAt),
    color: note.color,
    excerpt: note.excerpt || 'No writing yet.',
    body: note.body,
    scheduledFor: note.scheduledFor,
  }
}

export function resolveFolderForSave(
  folders: readonly Folder[],
  folderName: NoteFolder,
): Folder | undefined {
  const slug = FOLDER_TO_SLUG[folderName]
  return folders.find((folder) => folder.slug === slug)
}

async function fetchNotesBundle(client: ApiClient): Promise<NotesQueryData> {
  const response = await client.api.notes.$get()
  if (!response.ok) {
    throw new Error(`Failed to load notes (${response.status})`)
  }
  const data = (await response.json()) as { notes: ServerNote[]; folders: Folder[] }
  return {
    notes: data.notes.map(toUiNote),
    rawNotes: data.notes,
    folders: data.folders,
  }
}

export function useNotesQuery() {
  const client = useOptionalApiClient()
  return useQuery({
    queryKey: queryKeys.notes(),
    queryFn: () => {
      if (!client) throw new Error('API client unavailable')
      return fetchNotesBundle(client)
    },
    enabled: Boolean(client),
  })
}

export interface CreateNoteDraft {
  folder: NoteFolder
  title: string
  body: string
  scheduledFor?: string | null
}

export function useCreateNoteMutation() {
  const client = useOptionalApiClient()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (draft: CreateNoteDraft) => {
      if (!client) throw new Error('API client unavailable')
      const cached = queryClient.getQueryData<NotesQueryData>(queryKeys.notes())
      const folders = cached?.folders ?? (await fetchNotesBundle(client)).folders
      const folder = resolveFolderForSave(folders, draft.folder)
      if (!folder) {
        throw new Error(`Folder "${draft.folder}" not found`)
      }

      const response = await client.api.notes.$post({
        json: {
          folderId: folder.id,
          title: draft.title.trim() || 'Untitled note',
          body: draft.body,
          color: SLUG_TO_COLOR[folder.slug],
          scheduledFor: draft.scheduledFor ?? null,
        },
      })
      if (!response.ok) {
        throw new Error(`Failed to create note (${response.status})`)
      }
      const payload = (await response.json()) as { note: ServerNote }
      return payload.note
    },
    onMutate: async (draft) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.notes() })
      const previous = queryClient.getQueryData<NotesQueryData>(queryKeys.notes())
      if (!previous) return { previous }

      const slug = FOLDER_TO_SLUG[draft.folder]
      const folder = previous.folders.find((item) => item.slug === slug)
      const nowIso = new Date().toISOString()
      const optimisticId = `optimistic-${Date.now()}` as NoteId
      const optimisticServer: ServerNote = {
        id: optimisticId,
        workspaceId: previous.folders[0]?.workspaceId ?? ('' as ServerNote['workspaceId']),
        folderId: (folder?.id ?? '') as FolderId,
        folderSlug: slug,
        title: draft.title.trim() || 'Untitled note',
        body: draft.body,
        excerpt: deriveExcerpt(draft.body),
        color: SLUG_TO_COLOR[slug],
        scheduledFor: draft.scheduledFor ?? null,
        createdAt: nowIso,
        updatedAt: nowIso,
      }

      queryClient.setQueryData<NotesQueryData>(queryKeys.notes(), {
        ...previous,
        notes: [toUiNote(optimisticServer), ...previous.notes],
        rawNotes: [optimisticServer, ...previous.rawNotes],
      })
      return { previous }
    },
    onError: (_error, _draft, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKeys.notes(), context.previous)
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notes() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard() })
    },
  })
}

export interface UpdateNoteDraft {
  id: string
  title: string
  body: string
  scheduledFor?: string | null
}

export function useUpdateNoteMutation() {
  const client = useOptionalApiClient()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (draft: UpdateNoteDraft) => {
      if (!client) throw new Error('API client unavailable')
      const response = await client.api.notes[':id'].$patch({
        param: { id: draft.id as NoteId },
        json: {
          title: draft.title.trim() || 'Untitled note',
          body: draft.body,
          ...(draft.scheduledFor !== undefined ? { scheduledFor: draft.scheduledFor } : {}),
        },
      })
      if (!response.ok) {
        throw new Error(`Failed to update note (${response.status})`)
      }
      const payload = (await response.json()) as { note: ServerNote }
      return payload.note
    },
    onMutate: async (draft) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.notes() })
      const previous = queryClient.getQueryData<NotesQueryData>(queryKeys.notes())
      if (!previous) return { previous }

      const nextTitle = draft.title.trim() || 'Untitled note'
      const nextExcerpt = deriveExcerpt(draft.body) || 'No writing yet.'
      const nowMs = Date.now()
      const nowIso = new Date(nowMs).toISOString()

      queryClient.setQueryData<NotesQueryData>(queryKeys.notes(), {
        ...previous,
        notes: previous.notes.map((note) =>
          note.id === draft.id
            ? {
                ...note,
                title: nextTitle,
                body: draft.body,
                excerpt: nextExcerpt,
                date: 'Just now',
                updatedAt: nowMs,
                scheduledFor:
                  draft.scheduledFor !== undefined ? draft.scheduledFor : note.scheduledFor,
              }
            : note,
        ),
        rawNotes: previous.rawNotes.map((note) =>
          note.id === draft.id
            ? {
                ...note,
                title: nextTitle,
                body: draft.body,
                excerpt: deriveExcerpt(draft.body),
                updatedAt: nowIso,
                scheduledFor:
                  draft.scheduledFor !== undefined ? draft.scheduledFor : note.scheduledFor,
              }
            : note,
        ),
      })
      return { previous }
    },
    onError: (_error, _draft, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKeys.notes(), context.previous)
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notes() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard() })
    },
  })
}

export function useDeleteNoteMutation() {
  const client = useOptionalApiClient()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (noteId: string) => {
      if (!client) throw new Error('API client unavailable')
      const response = await client.api.notes[':id'].$delete({
        param: { id: noteId as NoteId },
      })
      if (!response.ok) {
        throw new Error(`Failed to delete note (${response.status})`)
      }
      return noteId
    },
    onMutate: async (noteId) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.notes() })
      const previous = queryClient.getQueryData<NotesQueryData>(queryKeys.notes())
      if (!previous) return { previous }

      queryClient.setQueryData<NotesQueryData>(queryKeys.notes(), {
        ...previous,
        notes: previous.notes.filter((note) => note.id !== noteId),
        rawNotes: previous.rawNotes.filter((note) => note.id !== noteId),
      })
      return { previous }
    },
    onError: (_error, _noteId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKeys.notes(), context.previous)
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notes() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard() })
    },
  })
}
