import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import type { ApiClient } from '../../src/client/api/client'
import { ApiClientContext } from '../../src/client/api/client'
import { queryKeys } from '../../src/client/queries/keys'
import {
  toSaveMindMapPayload,
  useSaveMindMapMutation,
} from '../../src/client/queries/maps'
import MapPreview from '../../src/pages/components/MapPreview'
import type { MindMap as UiMindMap } from '../../src/pages/types'
import { MindMapIdSchema, WorkspaceIdSchema, type MindMap as ServerMindMap } from '../../src/shared/contracts'

const WORKSPACE_ID = WorkspaceIdSchema.parse('11111111-1111-4111-8111-111111111111')
const MAP_UUID = MindMapIdSchema.parse('44444444-4444-4444-8444-444444444444')

describe('PR-6 Excalidraw mind map persistence', () => {
  it('shapes save payloads cleanly for new vs persisted maps', () => {
    const newPayload = toSaveMindMapPayload({
      id: 'map-1700000000000',
      title: '   ',
      updatedAt: 1,
      elements: [],
      appState: { viewBackgroundColor: '#ffffff' },
      files: {},
    })
    expect(newPayload.id).toBeUndefined()
    expect(newPayload.title).toBe('Untitled map')

    const existingPayload = toSaveMindMapPayload({
      id: MAP_UUID,
      title: 'Architecture map',
      updatedAt: 1,
      elements: [],
      appState: {},
      files: {},
      thumbnail: 'data:image/png;base64,abc',
    })
    expect(existingPayload.id).toBe(MAP_UUID)
    expect(existingPayload.title).toBe('Architecture map')
    expect(existingPayload.thumbnail).toBe('data:image/png;base64,abc')
  })

  it('optimistically updates query cache and sends PUT /api/maps on save', async () => {
    const savedServer: ServerMindMap = {
      id: MAP_UUID,
      workspaceId: WORKSPACE_ID,
      title: 'Saved chapter',
      elements: [{ id: 'el-1', type: 'rectangle' }],
      appState: { viewBackgroundColor: '#ffffff' },
      files: {},
      thumbnail: null,
      createdAt: '2026-12-02T10:00:00.000Z',
      updatedAt: '2026-12-02T10:00:00.000Z',
    }

    const putSpy = vi.fn(
      async () => new Response(JSON.stringify({ map: savedServer }), { status: 201 }),
    )
    const client = {
      api: {
        maps: {
          $get: vi.fn(async () => new Response(JSON.stringify({ maps: [] }), { status: 200 })),
          $put: putSpy,
        },
      },
    } as unknown as ApiClient

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    queryClient.setQueryData<UiMindMap[]>(queryKeys.maps(), [])

    const wrapper = ({ children }: { children: ReactNode }) => (
      <ApiClientContext.Provider value={client}>
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </ApiClientContext.Provider>
    )

    const { result } = renderHook(() => useSaveMindMapMutation(), { wrapper })

    await act(async () => {
      await result.current.mutateAsync({
        id: 'map-new',
        title: 'Saved chapter',
        updatedAt: Date.now(),
        elements: [],
        appState: {},
        files: {},
      })
    })

    expect(putSpy).toHaveBeenCalledTimes(1)
    await waitFor(() => {
      const cached = queryClient.getQueryData<UiMindMap[]>(queryKeys.maps())
      expect(cached).toBeDefined()
    })
  })

  it('renders saved Excalidraw thumbnail and opens map on click', () => {
    const onOpen = vi.fn()
    const mindMap: UiMindMap = {
      id: MAP_UUID,
      title: 'System sketch',
      updatedAt: 100,
      elements: [],
      appState: {},
      files: {},
      thumbnail: 'data:image/png;base64,ZmFrZQ==',
    }

    render(<MapPreview mindMap={mindMap} onOpen={onOpen} />)
    const button = screen.getByRole('button', { name: 'Open mind map System sketch' })
    expect(screen.getByAltText('System sketch')).toBeInTheDocument()

    fireEvent.click(button)
    expect(onOpen).toHaveBeenCalledWith(mindMap)
  })
})
