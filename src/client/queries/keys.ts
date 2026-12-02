export const queryKeys = {
  all: ['khataa'] as const,
  notes: () => [...queryKeys.all, 'notes'] as const,
  maps: () => [...queryKeys.all, 'maps'] as const,
  settings: () => [...queryKeys.all, 'settings'] as const,
  dashboard: (month?: string) =>
    month ? ([...queryKeys.all, 'dashboard', month] as const) : ([...queryKeys.all, 'dashboard'] as const),
}
