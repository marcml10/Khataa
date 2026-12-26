import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from '../../src/App'

describe('Khataa desktop workspace', () => {
  it('renders the home greeting and primary create action', () => {
    render(<App />)
    expect(
      screen.getAllByRole('heading', { name: 'Good morning, Alex' }).length,
    ).toBeGreaterThan(0)
    expect(
      screen.getAllByRole('button', { name: /New note/i }).length,
    ).toBeGreaterThan(0)
  })
})
