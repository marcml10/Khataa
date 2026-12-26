import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createSafeSessionStateStorage,
  readSessionJson,
  removeSessionItem,
  writeSessionJson,
} from '../../src/client/lib/sessionStorage'

describe('sessionStorage helpers', () => {
  beforeEach(() => {
    sessionStorage.clear()
    window.history.replaceState({}, '', '/')
  })

  it('writes, reads, validates, and removes JSON values safely', () => {
    const isCount = (value: unknown): value is { count: number } =>
      Boolean(value && typeof value === 'object' && typeof (value as { count?: unknown }).count === 'number')

    expect(writeSessionJson('test:key', { count: 3 })).toBe(true)
    expect(readSessionJson('test:key', isCount)).toEqual({ count: 3 })

    sessionStorage.setItem('test:bad-json', '{invalid')
    expect(readSessionJson('test:bad-json')).toBeNull()

    sessionStorage.setItem('test:wrong-shape', JSON.stringify({ count: 'three' }))
    expect(readSessionJson('test:wrong-shape', isCount)).toBeNull()

    removeSessionItem('test:key')
    expect(readSessionJson('test:key')).toBeNull()
  })

  it('handles QuotaExceededError and SecurityError without throwing', () => {
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError')
    })
    expect(writeSessionJson('test:quota', { ok: true })).toBe(false)
    setItemSpy.mockRestore()

    const sessionGetter = vi.spyOn(window, 'sessionStorage', 'get').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })
    expect(readSessionJson('test:blocked')).toBeNull()
    expect(writeSessionJson('test:blocked', { ok: true })).toBe(false)
    expect(() => removeSessionItem('test:blocked')).not.toThrow()

    const stateStorage = createSafeSessionStateStorage()
    expect(stateStorage.getItem('test:blocked')).toBeNull()
    expect(() => stateStorage.setItem('test:blocked', '1')).not.toThrow()
    expect(() => stateStorage.removeItem('test:blocked')).not.toThrow()
    sessionGetter.mockRestore()
  })
})
