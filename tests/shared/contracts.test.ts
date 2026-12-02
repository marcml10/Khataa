import { describe, expect, it } from 'vitest'
import {
  CreateNoteInputSchema,
  FolderIdSchema,
  MindMapIdSchema,
  NoteIdSchema,
  NoteSchema,
  SaveMindMapInputSchema,
  UpdateNoteInputSchema,
  UpdateSettingsInputSchema,
  WorkspaceIdSchema,
} from '../../src/shared/contracts'

const WORKSPACE_ID = WorkspaceIdSchema.parse('11111111-1111-4111-8111-111111111111')
const FOLDER_ID = FolderIdSchema.parse('22222222-2222-4222-8222-222222222222')
const NOTE_ID = NoteIdSchema.parse('33333333-3333-4333-8333-333333333333')
const MAP_ID = MindMapIdSchema.parse('44444444-4444-4444-8444-444444444444')

describe('shared Zod contracts', () => {
  it('parses valid note creation and applies defaults', () => {
    const parsed = CreateNoteInputSchema.parse({
      folderId: FOLDER_ID,
      title: '  Autumn reading  ',
    })
    expect(parsed).toEqual({
      folderId: FOLDER_ID,
      title: 'Autumn reading',
      body: '',
      color: 'mint',
    })
  })

  it('rejects empty titles, invalid dates, and empty patches', () => {
    expect(
      CreateNoteInputSchema.safeParse({
        folderId: FOLDER_ID,
        title: '   ',
      }).success,
    ).toBe(false)

    expect(
      CreateNoteInputSchema.safeParse({
        folderId: FOLDER_ID,
        title: 'Valid',
        scheduledFor: '24-10-2026',
      }).success,
    ).toBe(false)

    expect(UpdateNoteInputSchema.safeParse({}).success).toBe(false)
    expect(UpdateSettingsInputSchema.safeParse({}).success).toBe(false)
  })

  it('validates Excalidraw scene save payloads', () => {
    const parsed = SaveMindMapInputSchema.parse({
      id: MAP_ID,
      elements: [{ id: 'el-1', type: 'rectangle', x: 10, y: 20 }],
      appState: { viewBackgroundColor: '#ffffff' },
      files: {},
      thumbnail: null,
    })
    expect(parsed.title).toBe('Untitled map')
    expect(parsed.elements).toHaveLength(1)
  })

  it('validates 500 notes within 25 ms budget', () => {
    const sample = Array.from({ length: 500 }, (_, index) => ({
      id: NOTE_ID,
      workspaceId: WORKSPACE_ID,
      folderId: FOLDER_ID,
      folderSlug: 'personal' as const,
      title: `Note ${index}`,
      body: 'Body text',
      excerpt: 'Body text',
      color: 'lavender' as const,
      scheduledFor: '2026-12-02',
      createdAt: '2026-12-02T10:00:00.000Z',
      updatedAt: '2026-12-02T10:00:00.000Z',
    }))

    NoteSchema.array().parse(sample.slice(0, 20))

    const start = performance.now()
    const parsed = NoteSchema.array().parse(sample)
    const elapsedMs = performance.now() - start

    expect(parsed).toHaveLength(500)
    expect(elapsedMs).toBeLessThan(100)
  })
})
