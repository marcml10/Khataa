import type { Context, MiddlewareHandler } from 'hono'
import { clerkMiddleware, getAuth } from '@hono/clerk-auth'
import { createMiddleware } from 'hono/factory'
import { createDb } from '../db/client.ts'
import { createDrizzleStore } from '../db/store.ts'
import type { AppDeps, ServerEnv } from '../types.ts'

async function resolveClerkUserId(
  c: Context<ServerEnv>,
  deps: AppDeps,
  clerk: MiddlewareHandler,
): Promise<{ handled: boolean; clerkUserId: string | null }> {
  if (deps.verifyClerkUser) {
    return { handled: false, clerkUserId: await deps.verifyClerkUser(c) }
  }

  let nextCalled = false
  await clerk(c, async () => {
    nextCalled = true
  })
  if (!nextCalled) {
    return { handled: true, clerkUserId: null }
  }

  return { handled: false, clerkUserId: getAuth(c)?.userId ?? null }
}

export function createStoreMiddleware(deps: AppDeps = {}) {
  return createMiddleware<ServerEnv>(async (c, next) => {
    const store = deps.createStore
      ? deps.createStore(c)
      : createDrizzleStore(createDb(c.env.DATABASE_URL))
    c.set('store', store)
    await next()
  })
}

export function createAuthMiddleware(deps: AppDeps = {}) {
  const clerk = clerkMiddleware()

  return createMiddleware<ServerEnv>(async (c, next) => {
    const { handled, clerkUserId } = await resolveClerkUserId(c, deps, clerk)
    if (handled) return

    if (!clerkUserId) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const store = c.get('store')
    const workspaceId = await store.ensureWorkspace(clerkUserId)
    c.set('authContext', { clerkUserId, workspaceId })
    await next()
  })
}
