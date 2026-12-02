import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  CalendarDaySummary,
  DashboardStats,
  FolderSummary,
  UpdateSettingsInput,
  WorkspaceSettings,
} from '../../shared/contracts.ts'
import { useOptionalApiClient, type ApiClient } from '../api/client.ts'
import { queryKeys } from './keys.ts'

export interface DashboardPayload {
  stats: DashboardStats
  folders: FolderSummary[]
  calendarDays: CalendarDaySummary[]
}

async function fetchDashboard(client: ApiClient, month?: string): Promise<DashboardPayload> {
  const response = await client.api.dashboard.$get({
    query: month ? { month } : {},
  })
  if (!response.ok) {
    throw new Error(`Failed to load dashboard (${response.status})`)
  }
  return (await response.json()) as DashboardPayload
}

async function fetchSettings(client: ApiClient): Promise<WorkspaceSettings> {
  const response = await client.api.settings.$get()
  if (!response.ok) {
    throw new Error(`Failed to load settings (${response.status})`)
  }
  const data = (await response.json()) as { settings: WorkspaceSettings }
  return data.settings
}

export function useDashboardQuery(month?: string) {
  const client = useOptionalApiClient()
  return useQuery({
    queryKey: queryKeys.dashboard(month),
    queryFn: () => {
      if (!client) throw new Error('API client unavailable')
      return fetchDashboard(client, month)
    },
    enabled: Boolean(client),
  })
}

export function useSettingsQuery() {
  const client = useOptionalApiClient()
  return useQuery({
    queryKey: queryKeys.settings(),
    queryFn: () => {
      if (!client) throw new Error('API client unavailable')
      return fetchSettings(client)
    },
    enabled: Boolean(client),
  })
}

export function useUpdateSettingsMutation() {
  const client = useOptionalApiClient()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (patch: UpdateSettingsInput) => {
      if (!client) throw new Error('API client unavailable')
      const response = await client.api.settings.$patch({ json: patch })
      if (!response.ok) {
        throw new Error(`Failed to update settings (${response.status})`)
      }
      const data = (await response.json()) as { settings: WorkspaceSettings }
      return data.settings
    },
    onMutate: async (patch) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.settings() })
      const previous = queryClient.getQueryData<WorkspaceSettings>(queryKeys.settings())
      if (!previous) return { previous }

      queryClient.setQueryData<WorkspaceSettings>(queryKeys.settings(), {
        ...previous,
        ...patch,
        updatedAt: new Date().toISOString(),
      })
      return { previous }
    },
    onError: (_error, _patch, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKeys.settings(), context.previous)
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.settings() })
    },
  })
}
