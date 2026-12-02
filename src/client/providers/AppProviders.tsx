import { ClerkProvider, Show, SignIn, SignUp, useAuth } from '@clerk/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ApiClientContext, createApiClient, type ApiClient } from '../api/client.ts'
import { readSessionJson, writeSessionJson } from '../lib/sessionStorage.ts'

const AUTH_MODE_SESSION_KEY = 'khataa:auth-mode:v1'
type AuthMode = 'sign-in' | 'sign-up'

function isAuthMode(value: unknown): value is AuthMode {
  return value === 'sign-in' || value === 'sign-up'
}

function getInitialAuthMode(): AuthMode {
  if (typeof window === 'undefined') return 'sign-in'
  const param = new URLSearchParams(window.location.search).get('auth')
  if (isAuthMode(param)) return param
  return readSessionJson(AUTH_MODE_SESSION_KEY, isAuthMode) ?? 'sign-in'
}

function ClerkApiBridge({ children }: { children: ReactNode }) {
  const { getToken } = useAuth()
  const client = useMemo(() => createApiClient(getToken), [getToken])
  return <ApiClientContext.Provider value={client}>{children}</ApiClientContext.Provider>
}

function AuthGate() {
  const [mode, setMode] = useState<AuthMode>(getInitialAuthMode)

  useEffect(() => {
    writeSessionJson(AUTH_MODE_SESSION_KEY, mode)
  }, [mode])

  return (
    <main className="auth-shell">
      <div className="auth-card">
        <div className="brand">
          <span className="brand-mark">k</span>
          <span>khataa</span>
        </div>
        <p className="auth-subtitle">
          {mode === 'sign-in'
            ? 'Sign in to open your workspace.'
            : 'Create an account for your workspace.'}
        </p>
        {mode === 'sign-in' ? (
          <SignIn
            routing="hash"
            signUpUrl="/?auth=sign-up"
            fallbackRedirectUrl="/"
            signUpFallbackRedirectUrl="/"
          />
        ) : (
          <SignUp
            routing="hash"
            signInUrl="/?auth=sign-in"
            fallbackRedirectUrl="/"
            signInFallbackRedirectUrl="/"
          />
        )}
        <div id="clerk-captcha" />
        <button
          type="button"
          className="text-button"
          onClick={() => setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in')}
        >
          {mode === 'sign-in' ? 'Need an account? Sign up' : 'Already have an account? Sign in'}
        </button>
      </div>
    </main>
  )
}

export interface AppProvidersProps {
  publishableKey?: string
  apiClient?: ApiClient | null
  children: ReactNode
}

export default function AppProviders({
  publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY ?? '',
  apiClient = null,
  children,
}: AppProvidersProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
          },
        },
      }),
  )

  if (!publishableKey) {
    return (
      <ApiClientContext.Provider value={apiClient}>
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </ApiClientContext.Provider>
    )
  }

  return (
    <ClerkProvider
      publishableKey={publishableKey}
      signInFallbackRedirectUrl="/"
      signUpFallbackRedirectUrl="/"
      afterSignOutUrl="/"
    >
      <QueryClientProvider client={queryClient}>
        <Show when="signed-in" fallback={<AuthGate />}>
          <ClerkApiBridge>{children}</ClerkApiBridge>
        </Show>
      </QueryClientProvider>
    </ClerkProvider>
  )
}
