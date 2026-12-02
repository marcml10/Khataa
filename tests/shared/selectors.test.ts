import { describe, expect, it } from 'vitest'
import {
  FolderIdSchema,
  MindMapIdSchema,
  NoteIdSchema,
  WorkspaceIdSchema,
  type Folder,
  type MindMap,
  type Note,
} from '../../src/shared/contracts'
import {
  deriveCalendarDaySummaries,
  deriveDashboardStats,
  deriveExcerpt,
  deriveFolderSummaries,
} from '../../src/shared/selectors'

const WORKSPACE_ID = WorkspaceIdSchema.parse('11111111-1111-4111-8111-111111111111')
const PERSONAL_ID = FolderIdSchema.parse('22222222-2222-4222-8222-222222222221')
const WORKSPACE_FOLDER_ID = FolderIdSchema.parse('22222222-2222-4222-8222-222222222222')

const folders: Folder[] = [
  {
    id: PERSONAL_ID,
    workspaceId: WORKSPACE_ID,
    slug: 'personal',
    name: 'Personal',
    createdAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: WORKSPACE_FOLDER_ID,
    workspaceId: WORKSPACE_ID,
    slug: 'workspace',
    name: 'Workspace',
    createdAt: '2026-12-01T00:00:00.000Z',
  },
]

function makeNote(overrides: Partial<Note> & { idSuffix: string }): Note {
  const { idSuffix, ...rest } = overrides
  return {
    id: NoteIdSchema.parse(`33333333-3333-4333-8333-33333333330${idSuffix}`),
    workspaceId: WORKSPACE_ID,
    folderId: PERSONAL_ID,
    folderSlug: 'personal',
    title: `Note ${idSuffix}`,
    body: 'Body content',
    excerpt: 'Body content',
    color: 'mint',
    scheduledFor: null,
    createdAt: '2026-12-02T09:00:00.000Z',
    updatedAt: '2026-12-02T09:00:00.000Z',
    ...rest,
  }
}

describe('shared selectors', () => {
  it('derives normalized excerpts', () => {
    expect(deriveExcerpt('  hello   world \n line  ', 20)).toBe('hello world line')
    expect(deriveExcerpt('abcdefghij', 6)).toBe('abcde…')
  })

  it('derives folder note counts and latest timestamps', () => {
    const notes = [
      makeNote({ idSuffix: '1', updatedAt: '2026-12-01T10:00:00.000Z' }),
      makeNote({ idSuffix: '2', updatedAt: '2026-12-02T12:00:00.000Z' }),
    ]

    expect(deriveFolderSummaries(folders, notes)).toEqual([
      {
        folderId: PERSONAL_ID,
        slug: 'personal',
        name: 'Personal',
        noteCount: 2,
        latestUpdatedAt: '2026-12-02T12:00:00.000Z',
      },
      {
        folderId: WORKSPACE_FOLDER_ID,
        slug: 'workspace',
        name: 'Workspace',
        noteCount: 0,
        latestUpdatedAt: null,
      },
    ])
  })

  it('derives sorted calendar day counts filtered by month', () => {
    const notes = [
      makeNote({ idSuffix: '1', scheduledFor: '2026-12-10' }),
      makeNote({ idSuffix: '2', scheduledFor: '2026-12-05' }),
      makeNote({ idSuffix: '3', scheduledFor: '2026-12-10' }),
      makeNote({ idSuffix: '4', scheduledFor: '2026-11-29' }),
    ]

    expect(deriveCalendarDaySummaries(notes, '2026-12')).toEqual([
      { date: '2026-12-05', noteCount: 1 },
      { date: '2026-12-10', noteCount: 2 },
    ])
  })

  it('derives dashboard stats, focus streak, and weekly bars', () => {
    const notes = [
      makeNote({ idSuffix: '1', createdAt: '2026-11-30T08:00:00.000Z', updatedAt: '2026-11-30T08:00:00.000Z' }),
      makeNote({ idSuffix: '2', createdAt: '2026-12-01T08:00:00.000Z', updatedAt: '2026-12-01T08:00:00.000Z' }),
      makeNote({ idSuffix: '3', createdAt: '2026-12-02T08:00:00.000Z', updatedAt: '2026-12-02T08:00:00.000Z' }),
      makeNote({ idSuffix: '4', createdAt: '2026-12-02T11:00:00.000Z', updatedAt: '2026-12-02T11:00:00.000Z' }),
    ]
    const maps: MindMap[] = [
      {
        id: MindMapIdSchema.parse('44444444-4444-4444-8444-444444444444'),
        workspaceId: WORKSPACE_ID,
        title: 'Next chapter',
        elements: [
          { id: '1', isDeleted: false },
          { id: '2', isDeleted: true },
          { id: '3' },
        ],
        appState: {},
        files: {},
        thumbnail: null,
        createdAt: '2026-12-02T08:00:00.000Z',
        updatedAt: '2026-12-02T08:00:00.000Z',
      },
    ]

    const stats = deriveDashboardStats(notes, maps, new Date('2026-12-02T15:00:00.000Z'))
    expect(stats.notesCaptured).toBe(4)
    expect(stats.notesThisMonth).toBe(3)
    expect(stats.ideasConnected).toBe(2)
    expect(stats.mindMapCount).toBe(1)
    expect(stats.focusStreakDays).toBe(3)
    expect(stats.weeklyActivity.map((point) => point.heightPct)).toEqual([50, 50, 100, 0, 0, 0, 0])
  })
})
