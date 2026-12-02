import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createSafeSessionStateStorage,
  readSessionJson,
  removeSessionItem,
  writeSessionJson,
} from '../../src/client/lib/sessionStorage'
import AppProviders from '../../src/client/providers/AppProviders'

vi.mock('@clerk/react', () => ({
  ClerkProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  Show: ({ fallback }: { fallback: React.ReactNode }) => <>{fallback}</>,
  SignIn: () => <div data-testid="clerk-sign-in" />,
  SignUp: () => <div data-testid="clerk-sign-up" />,
  useAuth: () => ({ getToken: async () => null }),
}))

describe('sessionStorage helpers and auth mode persistence', () => {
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

  it('persists AuthGate mode in sessionStorage across refresh while honoring ?auth= overrides', () => {
    const first = render(
      <AppProviders publishableKey="pk_test_mock">
        <div>app</div>
      </AppProviders>,
    )
    expect(screen.getByTestId('clerk-sign-in')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Need an account? Sign up' }))
    expect(screen.getByTestId('clerk-sign-up')).toBeInTheDocument()
    expect(sessionStorage.getItem('khataa:auth-mode:v1')).toBe('"sign-up"')

    first.unmount()

    render(
      <AppProviders publishableKey="pk_test_mock">
        <div>app</div>
      </AppProviders>,
    )
    expect(screen.getByTestId('clerk-sign-up')).toBeInTheDocument()

    window.history.replaceState({}, '', '/?auth=sign-in')
    cleanupAndRemount()
  })
})

function cleanupAndRemount() {
  render(
    <AppProviders publishableKey="pk_test_mock">
      <div>app</div>
    </AppProviders>,
  )
  expect(screen.getAllByTestId('clerk-sign-in').length).toBeGreaterThan(0)
}
