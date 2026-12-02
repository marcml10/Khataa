import { Hono } from 'hono'
import { createAuthMiddleware, createStoreMiddleware } from './middleware/auth.ts'
import { createDashboardRoutes } from './routes/dashboard.ts'
import { createMapsRoutes } from './routes/maps.ts'
import { createNotesRoutes } from './routes/notes.ts'
import { createSettingsRoutes } from './routes/settings.ts'
import type { AppDeps, ServerEnv } from './types.ts'

export function createApp(deps: AppDeps = {}) {
  const storeMiddleware = createStoreMiddleware(deps)
  const authMiddleware = createAuthMiddleware(deps)

  const protectedApp = new Hono<ServerEnv>()
    .use('*', storeMiddleware, authMiddleware)
    .route('/notes', createNotesRoutes())
    .route('/maps', createMapsRoutes())
    .route('/settings', createSettingsRoutes())
    .route('/dashboard', createDashboardRoutes())

  return new Hono<ServerEnv>()
    .basePath('/api')
    .get('/health', (c) => c.json({ ok: true, service: 'khataa-api' }))
    .route('/', protectedApp)
}

export type AppType = ReturnType<typeof createApp>
