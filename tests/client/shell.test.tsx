import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createApiClient } from '../../src/client/api/client'
import AppProviders from '../../src/client/providers/AppProviders'
import AppShell from '../../src/client/shell/AppShell'
import { UI_STORE_SESSION_KEY, useUiStore } from '../../src/client/store/uiStore'
import type { Page } from '../../src/pages/types'

describe('uiStore and desktop AppShell', () => {
  beforeEach(() => {
    useUiStore.getState().resetUi()
  })

  it('transitions uiStore state cleanly', () => {
    const store = useUiStore.getState()
    expect(store.activePage).toBe('Home')
    expect(store.cmdKOpen).toBe(false)

    store.navigate('Library')
    store.setSearchQuery('autumn')
    store.toggleCmdK()

    const next = useUiStore.getState()
    expect(next.activePage).toBe('Library')
    expect(next.searchQuery).toBe('autumn')
    expect(next.cmdKOpen).toBe(true)
  })

  it('persists navigation and filter state to sessionStorage, excludes cmdKOpen, and handles corrupt JSON', async () => {
    const store = useUiStore.getState()
    store.navigate('Calendar')
    store.setLibraryFilter('maps')
    store.setSearchQuery('draft')
    store.setSelectedDay(15)
    store.setActiveNoteId('note-1')
    store.setEditingMapId('map-1')
    store.setCmdKOpen(true)

    const raw = sessionStorage.getItem(UI_STORE_SESSION_KEY)
    expect(raw).not.toBeNull()
    const parsed = JSON.parse(raw!) as { state: Record<string, unknown> }
    expect(parsed.state.activePage).toBe('Calendar')
    expect(parsed.state.libraryFilter).toBe('maps')
    expect(parsed.state.searchQuery).toBe('draft')
    expect(parsed.state.selectedDay).toBe(15)
    expect(parsed.state.activeNoteId).toBe('note-1')
    expect(parsed.state.editingMapId).toBe('map-1')
    expect(parsed.state.cmdKOpen).toBeUndefined()

    useUiStore.setState({
      activePage: 'Home',
      libraryFilter: 'all',
      searchQuery: '',
      selectedDay: 24,
      cmdKOpen: true,
      activeNoteId: null,
      editingMapId: null,
    })
    sessionStorage.setItem(UI_STORE_SESSION_KEY, raw!)

    await useUiStore.persist.rehydrate()
    const rehydrated = useUiStore.getState()
    expect(rehydrated.activePage).toBe('Calendar')
    expect(rehydrated.libraryFilter).toBe('maps')
    expect(rehydrated.searchQuery).toBe('draft')
    expect(rehydrated.selectedDay).toBe(15)
    expect(rehydrated.activeNoteId).toBe('note-1')
    expect(rehydrated.editingMapId).toBe('map-1')

    store.resetUi()
    expect(sessionStorage.getItem(UI_STORE_SESSION_KEY)).toBeNull()

    sessionStorage.setItem(UI_STORE_SESSION_KEY, '{not-valid-json')
    await expect(useUiStore.persist.rehydrate()).resolves.toBeUndefined()
    expect(useUiStore.getState().activePage).toBe('Home')
  })

  it('navigates across all 5 desktop routes and updates breadcrumb without window events', () => {
    const dispatchSpy = vi.spyOn(window, 'dispatchEvent')

    render(
      <AppProviders publishableKey="">
        <AppShell noteCount={5}>
          <main>Workspace body</main>
        </AppShell>
      </AppProviders>,
    )

    const routes: Page[] = ['Home', 'Library', 'Calendar', 'Dashboard', 'Settings']
    for (const route of routes) {
      fireEvent.click(screen.getByRole('button', { name: new RegExp(route) }))
      expect(useUiStore.getState().activePage).toBe(route)
      expect(screen.getByLabelText('Breadcrumb')).toHaveTextContent(`Your space / ${route}`)
    }

    const search = screen.getByPlaceholderText('Search anything...')
    fireEvent.change(search, { target: { value: 'quiet' } })
    expect(useUiStore.getState().searchQuery).toBe('quiet')

    fireEvent.keyDown(document, { key: 'k', ctrlKey: true })
    expect(useUiStore.getState().cmdKOpen).toBe(true)

    expect(dispatchSpy).not.toHaveBeenCalled()
    dispatchSpy.mockRestore()
  })

  it('attaches Clerk bearer token on hc<AppType> requests', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ ok: true, service: 'khataa-api' }), { status: 200 }))

    const client = createApiClient(async () => 'clerk_test_jwt')
    await client.api.health.$get()

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const requestInit = fetchSpy.mock.calls[0]?.[1]
    const headers = new Headers(requestInit?.headers)
    expect(headers.get('Authorization')).toBe('Bearer clerk_test_jwt')
    fetchSpy.mockRestore()
  })
})
