import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { UpdateSettingsInputSchema } from '../../shared/contracts.ts'
import type { ServerEnv } from '../types.ts'

export function createSettingsRoutes() {
  return new Hono<ServerEnv>()
    .get('/', async (c) => {
      const { workspaceId } = c.get('authContext')
      const settings = await c.get('store').getSettings(workspaceId)
      return c.json({ settings })
    })
    .patch('/', zValidator('json', UpdateSettingsInputSchema), async (c) => {
      const { workspaceId } = c.get('authContext')
      const settings = await c.get('store').updateSettings(workspaceId, c.req.valid('json'))
      return c.json({ settings })
    })
}
