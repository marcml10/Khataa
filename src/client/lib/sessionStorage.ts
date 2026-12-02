import type { StateStorage } from 'zustand/middleware'
import type { Note } from '../../pages/types.ts'

export function isNoteRecord(value: unknown): value is Note {
  if (!value || typeof value !== 'object') return false
  const note = value as Partial<Note>
  return (
    typeof note.id === 'string' &&
    note.id.length > 0 &&
    typeof note.updatedAt === 'number' &&
    Number.isFinite(note.updatedAt) &&
    typeof note.title === 'string' &&
    typeof note.category === 'string' &&
    typeof note.date === 'string' &&
    typeof note.color === 'string' &&
    typeof note.excerpt === 'string' &&
    typeof note.body === 'string' &&
    (note.scheduledFor === undefined || note.scheduledFor === null || typeof note.scheduledFor === 'string')
  )
}

export function getSessionStorage(): Storage | null {
  if (typeof window === 'undefined') return null
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

export function readSessionJson<T>(
  key: string,
  validate?: (value: unknown) => value is T,
): T | null {
  const storage = getSessionStorage()
  if (!storage) return null
  try {
    const serialized = storage.getItem(key)
    if (!serialized) return null
    const parsed: unknown = JSON.parse(serialized)
    if (validate && !validate(parsed)) return null
    return parsed as T
  } catch {
    return null
  }
}

export function writeSessionJson(key: string, value: unknown): boolean {
  const storage = getSessionStorage()
  if (!storage) return false
  try {
    storage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function removeSessionItem(key: string): void {
  const storage = getSessionStorage()
  if (!storage) return
  try {
    storage.removeItem(key)
  } catch {
    // Ignore unavailable storage.
  }
}

export function createSafeSessionStateStorage(): StateStorage {
  return {
    getItem: (name) => {
      const storage = getSessionStorage()
      if (!storage) return null
      try {
        return storage.getItem(name)
      } catch {
        return null
      }
    },
    setItem: (name, value) => {
      const storage = getSessionStorage()
      if (!storage) return
      try {
        storage.setItem(name, value)
      } catch {
        // Ignore unavailable or full storage.
      }
    },
    removeItem: (name) => {
      removeSessionItem(name)
    },
  }
}
