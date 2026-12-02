import { describe, expect, it } from 'vitest'
import { createApp } from '../../src/server/app'
import type { WorkspaceStore } from '../../src/server/types'
import {
  FolderIdSchema,
  MindMapIdSchema,
  NoteIdSchema,
  WorkspaceIdSchema,
  type CreateNoteInput,
  type Folder,
  type FolderSummary,
  type MindMap,
  type MindMapId,
  type Note,
  type NoteId,
  type SaveMindMapInput,
  type UpdateNoteInput,
  type UpdateSettingsInput,
  type WorkspaceId,
  type WorkspaceSettings,
} from '../../src/shared/contracts'
import { deriveExcerpt } from '../../src/shared/selectors'

function createMemoryStore(): WorkspaceStore {
  let seq = 1
  const nextUuid = (prefix: string) => {
    const tail = String(seq++).padStart(12, '0')
    return `${prefix}-0000-4000-8000-${tail}`
  }

  const workspacesByClerk = new Map<string, WorkspaceId>()
  const foldersByWorkspace = new Map<WorkspaceId, Folder[]>()
  const notesById = new Map<NoteId, Note>()
  const mapsById = new Map<MindMapId, MindMap>()
  const settingsByWorkspace = new Map<WorkspaceId, WorkspaceSettings>()

  return {
    async ensureWorkspace(clerkUserId: string) {
      const existing = workspacesByClerk.get(clerkUserId)
      if (existing) return existing

      const workspaceId = WorkspaceIdSchema.parse(nextUuid('10000000'))
      const now = new Date().toISOString()
      workspacesByClerk.set(clerkUserId, workspaceId)

      foldersByWorkspace.set(workspaceId, [
        {
          id: FolderIdSchema.parse(nextUuid('20000000')),
          workspaceId,
          slug: 'personal',
          name: 'Personal',
          createdAt: now,
        },
        {
          id: FolderIdSchema.parse(nextUuid('20000000')),
          workspaceId,
          slug: 'workspace',
          name: 'Workspace',
          createdAt: now,
        },
      ])

      settingsByWorkspace.set(workspaceId, {
        workspaceId,
        displayName: 'Alex Morgan',
        email: 'alex@example.com',
        appearance: 'light',
        defaultNoteView: 'comfortable',
        dailyReminder: false,
        updatedAt: now,
      })

      return workspaceId
    },

    async listFolders(workspaceId) {
      return foldersByWorkspace.get(workspaceId) ?? []
    },

    async listNotes(workspaceId) {
      return Array.from(notesById.values()).filter((note) => note.workspaceId === workspaceId)
    },

    async createNote(workspaceId, input: CreateNoteInput) {
      const folder = (foldersByWorkspace.get(workspaceId) ?? []).find(
        (candidate) => candidate.id === input.folderId,
      )
      if (!folder) return null

      const now = new Date().toISOString()
      const note: Note = {
        id: NoteIdSchema.parse(nextUuid('30000000')),
        workspaceId,
        folderId: folder.id,
        folderSlug: folder.slug,
        title: input.title,
        body: input.body,
        excerpt: deriveExcerpt(input.body),
        color: input.color,
        scheduledFor: input.scheduledFor ?? null,
        createdAt: now,
        updatedAt: now,
      }
      notesById.set(note.id, note)
      return note
    },

    async updateNote(workspaceId, noteId, input: UpdateNoteInput) {
      const existing = notesById.get(noteId)
      if (!existing || existing.workspaceId !== workspaceId) return null

      const folderId = input.folderId ?? existing.folderId
      const folder = (foldersByWorkspace.get(workspaceId) ?? []).find(
        (candidate) => candidate.id === folderId,
      )
      if (!folder) return null

      const body = input.body ?? existing.body
      const updated: Note = {
        ...existing,
        folderId: folder.id,
        folderSlug: folder.slug,
        title: input.title ?? existing.title,
        body,
        excerpt: deriveExcerpt(body),
        color: input.color ?? existing.color,
        scheduledFor:
          input.scheduledFor !== undefined ? input.scheduledFor : existing.scheduledFor,
        updatedAt: new Date().toISOString(),
      }
      notesById.set(noteId, updated)
      return updated
    },

    async deleteNote(workspaceId, noteId) {
      const existing = notesById.get(noteId)
      if (!existing || existing.workspaceId !== workspaceId) return false
      notesById.delete(noteId)
      return true
    },

    async listMindMaps(workspaceId) {
      return Array.from(mapsById.values()).filter((map) => map.workspaceId === workspaceId)
    },

    async saveMindMap(workspaceId, input: SaveMindMapInput) {
      const now = new Date().toISOString()
      if (input.id) {
        const existing = mapsById.get(input.id)
        if (!existing || existing.workspaceId !== workspaceId) return null
        const updated: MindMap = {
          ...existing,
          title: input.title,
          elements: input.elements,
          appState: input.appState,
          files: input.files,
          thumbnail: input.thumbnail ?? null,
          updatedAt: now,
        }
        mapsById.set(updated.id, updated)
        return updated
      }

      const created: MindMap = {
        id: MindMapIdSchema.parse(nextUuid('40000000')),
        workspaceId,
        title: input.title,
        elements: input.elements,
        appState: input.appState,
        files: input.files,
        thumbnail: input.thumbnail ?? null,
        createdAt: now,
        updatedAt: now,
      }
      mapsById.set(created.id, created)
      return created
    },

    async deleteMindMap(workspaceId, mapId) {
      const existing = mapsById.get(mapId)
      if (!existing || existing.workspaceId !== workspaceId) return false
      mapsById.delete(mapId)
      return true
    },

    async getSettings(workspaceId) {
      const settings = settingsByWorkspace.get(workspaceId)
      if (!settings) throw new Error('Settings missing')
      return settings
    },

    async updateSettings(workspaceId, input: UpdateSettingsInput) {
      const current = await this.getSettings(workspaceId)
      const updated: WorkspaceSettings = {
        ...current,
        ...input,
        updatedAt: new Date().toISOString(),
      }
      settingsByWorkspace.set(workspaceId, updated)
      return updated
    },
  }
}

function makeTestApp() {
  const store = createMemoryStore()
  return createApp({
    createStore: () => store,
    verifyClerkUser: (c) => c.req.header('x-test-user') ?? null,
  })
}

describe('Hono API and Clerk auth boundary', () => {
  it('keeps /api/health public and returns 401 for unauthenticated protected routes', async () => {
    const app = makeTestApp()

    const health = await app.request('/api/health')
    expect(health.status).toBe(200)

    for (const path of ['/api/notes', '/api/maps', '/api/settings', '/api/dashboard']) {
      const res = await app.request(path)
      expect(res.status).toBe(401)
    }
  })

  it('validates payloads and isolates workspaces across users', async () => {
    const app = makeTestApp()
    const userA = { 'x-test-user': 'clerk_user_a' }
    const userB = { 'x-test-user': 'clerk_user_b' }

    const dashA = await app.request('/api/dashboard', { headers: userA })
    expect(dashA.status).toBe(200)
    const dashBody = (await dashA.json()) as { folders: FolderSummary[] }
    const folderId = dashBody.folders[0]!.folderId

    const badCreate = await app.request('/api/notes', {
      method: 'POST',
      headers: { ...userA, 'content-type': 'application/json' },
      body: JSON.stringify({ folderId, title: '   ' }),
    })
    expect(badCreate.status).toBe(400)

    const createRes = await app.request('/api/notes', {
      method: 'POST',
      headers: { ...userA, 'content-type': 'application/json' },
      body: JSON.stringify({
        folderId,
        title: 'Autumn notes',
        body: 'Write clearly and keep scope small.',
        color: 'lavender',
        scheduledFor: '2026-12-02',
      }),
    })
    expect(createRes.status).toBe(201)
    const { note } = (await createRes.json()) as { note: Note }

    const crossPatch = await app.request(`/api/notes/${note.id}`, {
      method: 'PATCH',
      headers: { ...userB, 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Hijack' }),
    })
    expect(crossPatch.status).toBe(404)

    const crossDelete = await app.request(`/api/notes/${note.id}`, {
      method: 'DELETE',
      headers: userB,
    })
    expect(crossDelete.status).toBe(404)

    const mapSave = await app.request('/api/maps', {
      method: 'PUT',
      headers: { ...userA, 'content-type': 'application/json' },
      body: JSON.stringify({
        title: 'Next chapter',
        elements: [{ id: 'rect-1', type: 'rectangle' }],
      }),
    })
    expect(mapSave.status).toBe(201)

    const settingsPatch = await app.request('/api/settings', {
      method: 'PATCH',
      headers: { ...userA, 'content-type': 'application/json' },
      body: JSON.stringify({ dailyReminder: true }),
    })
    expect(settingsPatch.status).toBe(200)
    const updatedSettings = (await settingsPatch.json()) as { settings: WorkspaceSettings }
    expect(updatedSettings.settings.dailyReminder).toBe(true)

    const summaryRes = await app.request('/api/dashboard?month=2026-12', { headers: userA })
    expect(summaryRes.status).toBe(200)
    const summary = (await summaryRes.json()) as {
      stats: { notesCaptured: number; ideasConnected: number; mindMapCount: number }
      calendarDays: Array<{ date: string; noteCount: number }>
    }
    expect(summary.stats.notesCaptured).toBe(1)
    expect(summary.stats.ideasConnected).toBe(1)
    expect(summary.stats.mindMapCount).toBe(1)
    expect(summary.calendarDays).toEqual([{ date: '2026-12-02', noteCount: 1 }])
  })

  it('keeps Hono + Zod routing overhead under 15 ms p95 over 20 requests', async () => {
    const app = makeTestApp()
    const headers = { 'x-test-user': 'clerk_perf_user', 'content-type': 'application/json' }
    const dash = await app.request('/api/dashboard', { headers })
    const { folders } = (await dash.json()) as { folders: FolderSummary[] }
    const folderId = folders[0]!.folderId

    const durations: number[] = []
    for (let i = 0; i < 20; i++) {
      const start = performance.now()
      const created = await app.request('/api/notes', {
        method: 'POST',
        headers,
        body: JSON.stringify({ folderId, title: `Perf note ${i}` }),
      })
      expect(created.status).toBe(201)
      const listed = await app.request('/api/notes', { headers })
      expect(listed.status).toBe(200)
      durations.push(performance.now() - start)
    }

    durations.sort((a, b) => a - b)
    const p95 = durations[Math.floor(durations.length * 0.95)]!
    expect(p95).toBeLessThan(15)
  })
})
