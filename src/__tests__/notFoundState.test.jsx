import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, test, expect } from 'vitest'
import NotFoundState from '../components/ui/NotFoundState'
import NotFoundPage from '../pages/NotFoundPage'

const renderIn = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>)

describe('NotFoundState', () => {
  test('renders Klay, title, body and a way out', () => {
    renderIn(
      <NotFoundState
        title="This conversation is gone"
        body="It may have been deleted on another device."
        actions={[{ label: 'Back to chats', to: '/chat' }]}
      />,
    )
    expect(screen.getByRole('img', { name: /klay/i })).toBeInTheDocument()
    expect(screen.getByText('This conversation is gone')).toBeInTheDocument()
    expect(screen.getByText(/deleted on another device/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to chats' })).toHaveAttribute('href', '/chat')
  })

  test('every state offers at least one action — no dead ends', () => {
    renderIn(<NotFoundState title="Gone" actions={[{ label: 'Home', to: '/dashboard' }]} />)
    expect(screen.getAllByRole('link').length).toBeGreaterThan(0)
  })
})

describe('NotFoundPage (404)', () => {
  test('leads with the logo + Klay, no 404 eyebrow (claude.ai, 2026-12-09)', () => {
    renderIn(<NotFoundPage />)
    expect(screen.getByRole('img', { name: /klay/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    expect(screen.queryByText('404')).not.toBeInTheDocument()
    // standalone page: wordmark travels with it (no app chrome to sit under)
    expect(screen.getByText('Kolumn')).toBeInTheDocument()
  })

  test('offers one 40px way home, like claude.ai', () => {
    renderIn(<NotFoundPage />)
    const home = screen.getByRole('link', { name: 'Back to Dashboard' })
    expect(home).toHaveAttribute('href', '/dashboard')
    expect(home.className).toContain('h-control-lg')
    expect(screen.getAllByRole('link')).toHaveLength(1)
  })
})
