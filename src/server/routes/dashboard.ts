import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import {
  deriveCalendarDaySummaries,
  deriveDashboardStats,
  deriveFolderSummaries,
} from '../../shared/selectors.ts'
import type { ServerEnv } from '../types.ts'

const DashboardQuerySchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-\d{2}$/, 'Expected YYYY-MM month')
    .optional(),
})

export function createDashboardRoutes() {
  return new Hono<ServerEnv>().get('/', zValidator('query', DashboardQuerySchema), async (c) => {
    const { workspaceId } = c.get('authContext')
    const { month } = c.req.valid('query')
    const store = c.get('store')

    const [folders, notes, maps] = await Promise.all([
      store.listFolders(workspaceId),
      store.listNotes(workspaceId),
      store.listMindMaps(workspaceId),
    ])

    return c.json({
      stats: deriveDashboardStats(notes, maps),
      folders: deriveFolderSummaries(folders, notes),
      calendarDays: deriveCalendarDaySummaries(notes, month),
    })
  })
}
