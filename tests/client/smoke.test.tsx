import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../../src/App'
import { useUiStore } from '../../src/client/store/uiStore'

describe('Khataa shell smoke', () => {
  beforeEach(() => {
    useUiStore.getState().resetUi()
  })

  it('renders the top mode switcher and active workspace heading', () => {
    render(<App />)
    expect(screen.getByRole('navigation', { name: 'Workspace modes' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Home' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Lock vault/i })).toBeInTheDocument()
  })
})
