import { z } from 'zod'

export const WorkspaceIdSchema = z.string().uuid().brand<'WorkspaceId'>()
export const FolderIdSchema = z.string().uuid().brand<'FolderId'>()
export const NoteIdSchema = z.string().uuid().brand<'NoteId'>()
export const MindMapIdSchema = z.string().uuid().brand<'MindMapId'>()

export type WorkspaceId = z.infer<typeof WorkspaceIdSchema>
export type FolderId = z.infer<typeof FolderIdSchema>
export type NoteId = z.infer<typeof NoteIdSchema>
export type MindMapId = z.infer<typeof MindMapIdSchema>

export const NoteColorSchema = z.enum(['lavender', 'peach', 'mint'])
export type NoteColor = z.infer<typeof NoteColorSchema>

export const FolderSlugSchema = z.enum(['personal', 'workspace', 'reading'])
export type FolderSlug = z.infer<typeof FolderSlugSchema>

export const IsoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD date')
export const IsoDatetimeSchema = z.string().datetime({ offset: true })

export const FolderSchema = z.object({
  id: FolderIdSchema,
  workspaceId: WorkspaceIdSchema,
  slug: FolderSlugSchema,
  name: z.string().trim().min(1).max(80),
  createdAt: IsoDatetimeSchema,
})
export type Folder = z.infer<typeof FolderSchema>

export const NoteSchema = z.object({
  id: NoteIdSchema,
  workspaceId: WorkspaceIdSchema,
  folderId: FolderIdSchema,
  folderSlug: FolderSlugSchema,
  title: z.string().trim().min(1).max(200),
  body: z.string().max(100_000),
  excerpt: z.string().max(240),
  color: NoteColorSchema,
  scheduledFor: IsoDateSchema.nullable(),
  createdAt: IsoDatetimeSchema,
  updatedAt: IsoDatetimeSchema,
})
export type Note = z.infer<typeof NoteSchema>

export const CreateNoteInputSchema = z.object({
  folderId: FolderIdSchema,
  title: z.string().trim().min(1).max(200),
  body: z.string().max(100_000).default(''),
  color: NoteColorSchema.default('mint'),
  scheduledFor: IsoDateSchema.nullable().optional(),
})
export type CreateNoteInput = z.infer<typeof CreateNoteInputSchema>

export const UpdateNoteInputSchema = z
  .object({
    folderId: FolderIdSchema.optional(),
    title: z.string().trim().min(1).max(200).optional(),
    body: z.string().max(100_000).optional(),
    color: NoteColorSchema.optional(),
    scheduledFor: IsoDateSchema.nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided',
  })
export type UpdateNoteInput = z.infer<typeof UpdateNoteInputSchema>

export const ExcalidrawElementJsonSchema = z.record(z.string(), z.unknown())
export const ExcalidrawAppStateJsonSchema = z.record(z.string(), z.unknown())
export const ExcalidrawFilesJsonSchema = z.record(z.string(), z.unknown())

export const MindMapSchema = z.object({
  id: MindMapIdSchema,
  workspaceId: WorkspaceIdSchema,
  title: z.string().trim().min(1).max(200),
  elements: z.array(ExcalidrawElementJsonSchema),
  appState: ExcalidrawAppStateJsonSchema,
  files: ExcalidrawFilesJsonSchema,
  thumbnail: z.string().max(500_000).nullable(),
  createdAt: IsoDatetimeSchema,
  updatedAt: IsoDatetimeSchema,
})
export type MindMap = z.infer<typeof MindMapSchema>

export const SaveMindMapInputSchema = z.object({
  id: MindMapIdSchema.optional(),
  title: z.string().trim().min(1).max(200).default('Untitled map'),
  elements: z.array(ExcalidrawElementJsonSchema).default([]),
  appState: ExcalidrawAppStateJsonSchema.default({}),
  files: ExcalidrawFilesJsonSchema.default({}),
  thumbnail: z.string().max(500_000).nullable().optional(),
})
export type SaveMindMapInput = z.infer<typeof SaveMindMapInputSchema>

export const AppearanceSchema = z.enum(['light', 'dark', 'system'])
export const DefaultNoteViewSchema = z.enum(['comfortable', 'compact'])

export const WorkspaceSettingsSchema = z.object({
  workspaceId: WorkspaceIdSchema,
  displayName: z.string().trim().min(1).max(120),
  email: z.string().email().max(254),
  appearance: AppearanceSchema,
  defaultNoteView: DefaultNoteViewSchema,
  dailyReminder: z.boolean(),
  updatedAt: IsoDatetimeSchema,
})
export type WorkspaceSettings = z.infer<typeof WorkspaceSettingsSchema>

export const UpdateSettingsInputSchema = z
  .object({
    displayName: z.string().trim().min(1).max(120).optional(),
    appearance: AppearanceSchema.optional(),
    defaultNoteView: DefaultNoteViewSchema.optional(),
    dailyReminder: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided',
  })
export type UpdateSettingsInput = z.infer<typeof UpdateSettingsInputSchema>

export const FolderSummarySchema = z.object({
  folderId: FolderIdSchema,
  slug: FolderSlugSchema,
  name: z.string(),
  noteCount: z.number().int().nonnegative(),
  latestUpdatedAt: IsoDatetimeSchema.nullable(),
})
export type FolderSummary = z.infer<typeof FolderSummarySchema>

export const CalendarDaySummarySchema = z.object({
  date: IsoDateSchema,
  noteCount: z.number().int().nonnegative(),
})
export type CalendarDaySummary = z.infer<typeof CalendarDaySummarySchema>

export const WeeklyActivityPointSchema = z.object({
  label: z.enum(['M', 'T', 'W', 'T', 'F', 'S', 'S']),
  date: IsoDateSchema,
  count: z.number().int().nonnegative(),
  heightPct: z.number().int().min(0).max(100),
})
export type WeeklyActivityPoint = z.infer<typeof WeeklyActivityPointSchema>

export const DashboardStatsSchema = z.object({
  notesCaptured: z.number().int().nonnegative(),
  notesThisMonth: z.number().int().nonnegative(),
  ideasConnected: z.number().int().nonnegative(),
  mindMapCount: z.number().int().nonnegative(),
  focusStreakDays: z.number().int().nonnegative(),
  weeklyActivity: z.array(WeeklyActivityPointSchema).length(7),
})
export type DashboardStats = z.infer<typeof DashboardStatsSchema>
