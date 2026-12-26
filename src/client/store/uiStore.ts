import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { JournalFilter, LibraryFilter, Page } from '../../pages/types.ts'
import { createSafeSessionStateStorage, removeSessionItem } from '../lib/sessionStorage.ts'

export const UI_STORE_SESSION_KEY = 'khataa:ui:v2'

export interface UiState {
  activePage: Page
  libraryFilter: LibraryFilter
  journalFilter: JournalFilter
  searchQuery: string
  notesTagFilter: string | null
  selectedDay: number
  cmdKOpen: boolean
  activeNoteId: string | null
  activeJournalId: string | null
  editingMapId: string | null
  vaultLocked: boolean
  navigate: (page: Page) => void
  setLibraryFilter: (filter: LibraryFilter) => void
  setJournalFilter: (filter: JournalFilter) => void
  setSearchQuery: (query: string) => void
  setNotesTagFilter: (tag: string | null) => void
  setSelectedDay: (day: number) => void
  setCmdKOpen: (open: boolean) => void
  toggleCmdK: () => void
  setActiveNoteId: (id: string | null) => void
  setActiveJournalId: (id: string | null) => void
  setEditingMapId: (id: string | null) => void
  lockVault: () => void
  unlockVault: () => void
  resetUi: () => void
}

const initialUiState = {
  activePage: 'Home' as Page,
  libraryFilter: 'all' as LibraryFilter,
  journalFilter: 'all' as JournalFilter,
  searchQuery: '',
  notesTagFilter: null as string | null,
  selectedDay: 25,
  cmdKOpen: false,
  activeNoteId: null as string | null,
  activeJournalId: null as string | null,
  editingMapId: null as string | null,
  vaultLocked: false,
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      ...initialUiState,
      navigate: (activePage) => set({ activePage }),
      setLibraryFilter: (libraryFilter) => set({ libraryFilter }),
      setJournalFilter: (journalFilter) => set({ journalFilter }),
      setSearchQuery: (searchQuery) => set({ searchQuery }),
      setNotesTagFilter: (notesTagFilter) => set({ notesTagFilter }),
      setSelectedDay: (selectedDay) => set({ selectedDay }),
      setCmdKOpen: (cmdKOpen) => set({ cmdKOpen }),
      toggleCmdK: () => set((state) => ({ cmdKOpen: !state.cmdKOpen })),
      setActiveNoteId: (activeNoteId) => set({ activeNoteId }),
      setActiveJournalId: (activeJournalId) => set({ activeJournalId }),
      setEditingMapId: (editingMapId) => set({ editingMapId }),
      lockVault: () => set({ vaultLocked: true, cmdKOpen: false }),
      unlockVault: () => set({ vaultLocked: false }),
      resetUi: () => {
        set(initialUiState)
        removeSessionItem(UI_STORE_SESSION_KEY)
      },
    }),
    {
      name: UI_STORE_SESSION_KEY,
      storage: createJSONStorage(createSafeSessionStateStorage),
      partialize: (state) => ({
        activePage: state.activePage,
        libraryFilter: state.libraryFilter,
        journalFilter: state.journalFilter,
        searchQuery: state.searchQuery,
        notesTagFilter: state.notesTagFilter,
        selectedDay: state.selectedDay,
        activeNoteId: state.activeNoteId,
        activeJournalId: state.activeJournalId,
        editingMapId: state.editingMapId,
        vaultLocked: state.vaultLocked,
      }),
    },
  ),
)
