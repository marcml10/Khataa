import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import AppProviders from './client/providers/AppProviders.tsx'
import ClerkAccountSlot from './client/providers/ClerkAccountSlot.tsx'
import './index.css'

const hasClerkKey = Boolean(import.meta.env.VITE_CLERK_PUBLISHABLE_KEY)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProviders>
      <App userSlot={hasClerkKey ? <ClerkAccountSlot /> : undefined} />
    </AppProviders>
  </StrictMode>,
)
