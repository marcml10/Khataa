import { useAuth } from '@clerk/react'
import { hc } from 'hono/client'
import { createContext, useContext, useMemo } from 'react'
import type { AppType } from '../../server/app.ts'

export type GetToken = () => Promise<string | null>

export function createApiClient(getToken: GetToken) {
  return hc<AppType>('/', {
    fetch: async (input: RequestInfo | URL, init?: RequestInit) => {
      const token = await getToken()
      const headers = new Headers(init?.headers)
      if (token) {
        headers.set('Authorization', `Bearer ${token}`)
      }
      return fetch(input, { ...init, headers })
    },
  })
}

export type ApiClient = ReturnType<typeof createApiClient>

export const ApiClientContext = createContext<ApiClient | null>(null)

export function useOptionalApiClient(): ApiClient | null {
  return useContext(ApiClientContext)
}

export function useApiClient(): ApiClient {
  const { getToken } = useAuth()
  return useMemo(() => createApiClient(getToken), [getToken])
}
