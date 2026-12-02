import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { LibraryFilter, Page } from '../../pages/types.ts'
import { createSafeSessionStateStorage, removeSessionItem } from '../lib/sessionStorage.ts'

export const UI_STORE_SESSION_KEY = 'khataa:ui:v1'

export interface UiState {
  activePage: Page
  libraryFilter: LibraryFilter
  searchQuery: string
  selectedDay: number
  cmdKOpen: boolean
  activeNoteId: string | null
  editingMapId: string | null
  navigate: (page: Page) => void
  setLibraryFilter: (filter: LibraryFilter) => void
  setSearchQuery: (query: string) => void
  setSelectedDay: (day: number) => void
  setCmdKOpen: (open: boolean) => void
  toggleCmdK: () => void
  setActiveNoteId: (id: string | null) => void
  setEditingMapId: (id: string | null) => void
  resetUi: () => void
}

const initialUiState = {
  activePage: 'Home' as Page,
  libraryFilter: 'all' as LibraryFilter,
  searchQuery: '',
  selectedDay: 24,
  cmdKOpen: false,
  activeNoteId: null as string | null,
  editingMapId: null as string | null,
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      ...initialUiState,
      navigate: (activePage) => set({ activePage }),
      setLibraryFilter: (libraryFilter) => set({ libraryFilter }),
      setSearchQuery: (searchQuery) => set({ searchQuery }),
      setSelectedDay: (selectedDay) => set({ selectedDay }),
      setCmdKOpen: (cmdKOpen) => set({ cmdKOpen }),
      toggleCmdK: () => set((state) => ({ cmdKOpen: !state.cmdKOpen })),
      setActiveNoteId: (activeNoteId) => set({ activeNoteId }),
      setEditingMapId: (editingMapId) => set({ editingMapId }),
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
        searchQuery: state.searchQuery,
        selectedDay: state.selectedDay,
        activeNoteId: state.activeNoteId,
        editingMapId: state.editingMapId,
      }),
    },
  ),
)
