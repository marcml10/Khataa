import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import type { AppState, BinaryFiles } from '@excalidraw/excalidraw/types'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { MindMap as UiMindMap } from '../../pages/types.ts'
import type {
  MindMap as ServerMindMap,
  MindMapId,
  SaveMindMapInput,
} from '../../shared/contracts.ts'
import { useOptionalApiClient, type ApiClient } from '../api/client.ts'
import { queryKeys } from './keys.ts'

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function isPersistedMapId(id: string): id is MindMapId {
  return UUID_PATTERN.test(id)
}

export function toUiMindMap(map: ServerMindMap): UiMindMap {
  return {
    id: map.id,
    title: map.title,
    updatedAt: Date.parse(map.updatedAt) || Date.now(),
    elements: map.elements as unknown as ExcalidrawElement[],
    appState: map.appState as Partial<AppState>,
    files: map.files as unknown as BinaryFiles,
    thumbnail: map.thumbnail ?? undefined,
  }
}

export function toSaveMindMapPayload(mindMap: UiMindMap): SaveMindMapInput {
  return {
    ...(isPersistedMapId(mindMap.id) ? { id: mindMap.id } : {}),
    title: mindMap.title.trim() || 'Untitled map',
    elements: mindMap.elements as unknown as Record<string, unknown>[],
    appState: mindMap.appState as Record<string, unknown>,
    files: mindMap.files as unknown as Record<string, unknown>,
    thumbnail: mindMap.thumbnail ?? null,
  }
}

async function fetchMaps(client: ApiClient): Promise<UiMindMap[]> {
  const response = await client.api.maps.$get()
  if (!response.ok) {
    throw new Error(`Failed to load mind maps (${response.status})`)
  }
  const data = (await response.json()) as { maps: ServerMindMap[] }
  return data.maps.map(toUiMindMap)
}

export function useMindMapsQuery() {
  const client = useOptionalApiClient()
  return useQuery({
    queryKey: queryKeys.maps(),
    queryFn: () => {
      if (!client) throw new Error('API client unavailable')
      return fetchMaps(client)
    },
    enabled: Boolean(client),
  })
}

export function useSaveMindMapMutation() {
  const client = useOptionalApiClient()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (mindMap: UiMindMap) => {
      if (!client) throw new Error('API client unavailable')
      const response = await client.api.maps.$put({
        json: toSaveMindMapPayload(mindMap),
      })
      if (!response.ok) {
        throw new Error(`Failed to save mind map (${response.status})`)
      }
      const data = (await response.json()) as { map: ServerMindMap }
      return toUiMindMap(data.map)
    },
    onMutate: async (mindMap) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.maps() })
      const previous = queryClient.getQueryData<UiMindMap[]>(queryKeys.maps())
      if (!previous) return { previous }

      const normalized: UiMindMap = {
        ...mindMap,
        title: mindMap.title.trim() || 'Untitled map',
        updatedAt: Date.now(),
      }
      const exists = previous.some((item) => item.id === mindMap.id)
      const next = exists
        ? previous.map((item) => (item.id === mindMap.id ? normalized : item))
        : [normalized, ...previous]

      queryClient.setQueryData<UiMindMap[]>(queryKeys.maps(), next)
      return { previous }
    },
    onError: (_error, _mindMap, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKeys.maps(), context.previous)
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.maps() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard() })
    },
  })
}
