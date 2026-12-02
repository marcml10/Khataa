import {
  boolean,
  date,
  index,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import type {
  FolderId,
  MindMapId,
  NoteId,
  WorkspaceId,
} from '../../shared/contracts.ts'

export const noteColorEnum = pgEnum('note_color', ['lavender', 'peach', 'mint'])
export const folderSlugEnum = pgEnum('folder_slug', ['personal', 'workspace', 'reading'])
export const appearanceEnum = pgEnum('appearance', ['light', 'dark', 'system'])
export const defaultNoteViewEnum = pgEnum('default_note_view', ['comfortable', 'compact'])

export const workspaces = pgTable(
  'workspaces',
  {
    id: uuid('id').$type<WorkspaceId>().defaultRandom().primaryKey(),
    clerkUserId: text('clerk_user_id').notNull(),
    name: text('name').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table) => [uniqueIndex('workspaces_clerk_user_uidx').on(table.clerkUserId)],
)

export const folders = pgTable(
  'folders',
  {
    id: uuid('id').$type<FolderId>().defaultRandom().primaryKey(),
    workspaceId: uuid('workspace_id')
      .$type<WorkspaceId>()
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    slug: folderSlugEnum('slug').notNull(),
    name: text('name').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table) => [uniqueIndex('folders_workspace_slug_uidx').on(table.workspaceId, table.slug)],
)

export const notes = pgTable(
  'notes',
  {
    id: uuid('id').$type<NoteId>().defaultRandom().primaryKey(),
    workspaceId: uuid('workspace_id')
      .$type<WorkspaceId>()
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    folderId: uuid('folder_id')
      .$type<FolderId>()
      .notNull()
      .references(() => folders.id, { onDelete: 'restrict' }),
    title: text('title').notNull(),
    body: text('body').notNull().default(''),
    excerpt: text('excerpt').notNull().default(''),
    color: noteColorEnum('color').notNull().default('mint'),
    scheduledFor: date('scheduled_for', { mode: 'string' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('notes_workspace_updated_idx').on(table.workspaceId, table.updatedAt),
    index('notes_workspace_scheduled_idx').on(table.workspaceId, table.scheduledFor),
  ],
)

export const mindMaps = pgTable(
  'mind_maps',
  {
    id: uuid('id').$type<MindMapId>().defaultRandom().primaryKey(),
    workspaceId: uuid('workspace_id')
      .$type<WorkspaceId>()
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    title: text('title').notNull().default('Untitled map'),
    elements: jsonb('elements').$type<Record<string, unknown>[]>().notNull().default([]),
    appState: jsonb('app_state').$type<Record<string, unknown>>().notNull().default({}),
    files: jsonb('files').$type<Record<string, unknown>>().notNull().default({}),
    thumbnail: text('thumbnail'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table) => [index('mind_maps_workspace_updated_idx').on(table.workspaceId, table.updatedAt)],
)

export const workspaceSettings = pgTable('workspace_settings', {
  workspaceId: uuid('workspace_id')
    .$type<WorkspaceId>()
    .primaryKey()
    .references(() => workspaces.id, { onDelete: 'cascade' }),
  displayName: text('display_name').notNull(),
  email: text('email').notNull(),
  appearance: appearanceEnum('appearance').notNull().default('light'),
  defaultNoteView: defaultNoteViewEnum('default_note_view').notNull().default('comfortable'),
  dailyReminder: boolean('daily_reminder').notNull().default(false),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
    .defaultNow()
    .notNull(),
})

export type WorkspaceRow = typeof workspaces.$inferSelect
export type FolderRow = typeof folders.$inferSelect
export type NoteRow = typeof notes.$inferSelect
export type MindMapRow = typeof mindMaps.$inferSelect
export type WorkspaceSettingsRow = typeof workspaceSettings.$inferSelect
