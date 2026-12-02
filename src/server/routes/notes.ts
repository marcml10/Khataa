import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import {
  CreateNoteInputSchema,
  NoteIdSchema,
  UpdateNoteInputSchema,
} from '../../shared/contracts.ts'
import type { ServerEnv } from '../types.ts'

const NoteIdParamSchema = z.object({ id: NoteIdSchema })

export function createNotesRoutes() {
  return new Hono<ServerEnv>()
    .get('/', async (c) => {
      const { workspaceId } = c.get('authContext')
      const store = c.get('store')
      const [items, folders] = await Promise.all([
        store.listNotes(workspaceId),
        store.listFolders(workspaceId),
      ])
      return c.json({ notes: items, folders })
    })
    .post('/', zValidator('json', CreateNoteInputSchema), async (c) => {
      const { workspaceId } = c.get('authContext')
      const note = await c.get('store').createNote(workspaceId, c.req.valid('json'))
      if (!note) {
        return c.json({ error: 'Folder not found' }, 404)
      }
      return c.json({ note }, 201)
    })
    .patch(
      '/:id',
      zValidator('param', NoteIdParamSchema),
      zValidator('json', UpdateNoteInputSchema),
      async (c) => {
        const { workspaceId } = c.get('authContext')
        const { id } = c.req.valid('param')
        const note = await c.get('store').updateNote(workspaceId, id, c.req.valid('json'))
        if (!note) {
          return c.json({ error: 'Note or folder not found' }, 404)
        }
        return c.json({ note })
      },
    )
    .delete('/:id', zValidator('param', NoteIdParamSchema), async (c) => {
      const { workspaceId } = c.get('authContext')
      const { id } = c.req.valid('param')
      const deleted = await c.get('store').deleteNote(workspaceId, id)
      if (!deleted) {
        return c.json({ error: 'Note not found' }, 404)
      }
      return c.json({ deleted: true, id })
    })
}
