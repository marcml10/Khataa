import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { MindMapIdSchema, SaveMindMapInputSchema } from '../../shared/contracts.ts'
import type { ServerEnv } from '../types.ts'

const MapIdParamSchema = z.object({ id: MindMapIdSchema })

export function createMapsRoutes() {
  return new Hono<ServerEnv>()
    .get('/', async (c) => {
      const { workspaceId } = c.get('authContext')
      const maps = await c.get('store').listMindMaps(workspaceId)
      return c.json({ maps })
    })
    .put('/', zValidator('json', SaveMindMapInputSchema), async (c) => {
      const { workspaceId } = c.get('authContext')
      const input = c.req.valid('json')
      const map = await c.get('store').saveMindMap(workspaceId, input)
      if (!map) {
        return c.json({ error: 'Mind map not found' }, 404)
      }
      return c.json({ map }, input.id ? 200 : 201)
    })
    .delete('/:id', zValidator('param', MapIdParamSchema), async (c) => {
      const { workspaceId } = c.get('authContext')
      const { id } = c.req.valid('param')
      const deleted = await c.get('store').deleteMindMap(workspaceId, id)
      if (!deleted) {
        return c.json({ error: 'Mind map not found' }, 404)
      }
      return c.json({ deleted: true, id })
    })
}
