import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AppShell from '../../src/client/shell/AppShell'
import { UI_STORE_SESSION_KEY, useUiStore } from '../../src/client/store/uiStore'
import type { Page } from '../../src/pages/types'

describe('uiStore and laptop AppShell', () => {
  beforeEach(() => {
    useUiStore.getState().resetUi()
  })

  it('transitions uiStore state cleanly', () => {
    const store = useUiStore.getState()
    expect(store.activePage).toBe('Home')
    expect(store.cmdKOpen).toBe(false)
    expect(store.vaultLocked).toBe(false)

    store.navigate('Notes')
    store.setSearchQuery('spatial')
    store.toggleCmdK()
    store.lockVault()

    const next = useUiStore.getState()
    expect(next.activePage).toBe('Notes')
    expect(next.searchQuery).toBe('spatial')
    expect(next.cmdKOpen).toBe(false)
    expect(next.vaultLocked).toBe(true)
  })

  it('persists navigation and filter state to sessionStorage, excludes cmdKOpen, and handles corrupt JSON', async () => {
    const store = useUiStore.getState()
    store.navigate('Journal')
    store.setJournalFilter('encrypted')
    store.setSearchQuery('draft')
    store.setActiveNoteId('note-1')
    store.setActiveJournalId('j-1')
    store.setEditingMapId('map-1')
    store.setCmdKOpen(true)

    const raw = sessionStorage.getItem(UI_STORE_SESSION_KEY)
    expect(raw).not.toBeNull()
    const parsed = JSON.parse(raw!) as { state: Record<string, unknown> }
    expect(parsed.state.activePage).toBe('Journal')
    expect(parsed.state.journalFilter).toBe('encrypted')
    expect(parsed.state.searchQuery).toBe('draft')
    expect(parsed.state.activeNoteId).toBe('note-1')
    expect(parsed.state.activeJournalId).toBe('j-1')
    expect(parsed.state.editingMapId).toBe('map-1')
    expect(parsed.state.cmdKOpen).toBeUndefined()

    store.resetUi()
    expect(sessionStorage.getItem(UI_STORE_SESSION_KEY)).toBeNull()

    sessionStorage.setItem(UI_STORE_SESSION_KEY, '{not-valid-json')
    await expect(useUiStore.persist.rehydrate()).resolves.toBeUndefined()
    expect(useUiStore.getState().activePage).toBe('Home')
  })

  it('switches across all 5 laptop top-bar modes and handles Ctrl+K', () => {
    const onLockVault = vi.fn()
    render(
      <AppShell onLockVault={onLockVault}>
        <main>Workspace body</main>
      </AppShell>,
    )

    const routes: Page[] = ['Home', 'Notes', 'Mindmaps', 'Journal', 'Vault']
    for (const route of routes) {
      fireEvent.click(screen.getByRole('button', { name: route }))
      expect(useUiStore.getState().activePage).toBe(route)
      expect(screen.getByRole('button', { name: route })).toHaveAttribute('aria-current', 'page')
    }

    fireEvent.keyDown(document, { key: 'k', ctrlKey: true })
    expect(useUiStore.getState().cmdKOpen).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: /Lock vault/i }))
    expect(onLockVault).toHaveBeenCalledTimes(1)
  })
})
