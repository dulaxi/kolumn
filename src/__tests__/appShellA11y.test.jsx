import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('../lib/supabase', () => {
  const { createMockSupabase } = require('./mocks/supabase')
  return { supabase: createMockSupabase() }
})
vi.mock('../utils/logger', () => ({ logError: vi.fn(), logInfo: vi.fn() }))
vi.mock('../hooks/useAppData', () => ({
  useAppData: () => ({ showMigration: false, migrating: false, handleMigrate: vi.fn(), handleSkipMigration: vi.fn() }),
}))

import { render, screen, cleanup, act } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import AppLayout from '../components/layout/AppLayout'
import FreePlanPill from '../components/layout/FreePlanPill'
import { useAuthStore } from '../store/authStore'
import { useSettingsStore } from '../store/settingsStore'
import { useBoardStore } from '../store/boardStore'

const setWidth = (desktop) => {
  window.matchMedia = vi.fn().mockImplementation((query) => ({
    matches: desktop ? /min-width/.test(query) : /max-width/.test(query),
    media: query, onchange: null,
    addListener: vi.fn(), removeListener: vi.fn(),
    addEventListener: vi.fn(), removeEventListener: vi.fn(),
  }))
}

const renderShell = (page = <p>Page</p>) => render(
  <MemoryRouter initialEntries={['/projects']}>
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/projects" element={page} />
      </Route>
    </Routes>
  </MemoryRouter>,
)

beforeEach(() => {
  setWidth(true)
  useAuthStore.setState({ user: { id: 'u1' }, profile: { id: 'u1', tier: 'free', onboarded_at: '2026-01-01' } })
  useBoardStore.setState({ boards: {}, cards: {}, columns: {}, activeBoardId: null })
  useSettingsStore.setState({ mobileMenuOpen: false, sidebarCollapsed: false })
})
afterEach(cleanup)

// Audit A13: a skip link is the first tab stop and lands on <main>; the
// sidebar and its nav are named landmarks.
describe('app shell landmarks', () => {
  test('skip link targets a focusable main', () => {
    renderShell()
    const skip = screen.getByRole('link', { name: /skip to content/i })
    expect(skip).toHaveAttribute('href', '#main')
    expect(skip.className).toContain('sr-only')
    const main = screen.getByRole('main')
    expect(main).toHaveAttribute('id', 'main')
    expect(main).toHaveAttribute('tabindex', '-1')
    // The first tab stop in the shell.
    const first = document.querySelector('a[href], button, input, [tabindex]:not([tabindex="-1"])')
    expect(first).toBe(skip)
  })

  test('the sidebar and its nav are named', () => {
    renderShell()
    expect(screen.getByRole('complementary', { name: 'Sidebar' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument()
  })
})

// Audit A12: the phone drawer takes focus on open, makes the page inert,
// and gives focus back to its opener on close.
describe('phone drawer focus', () => {
  test('open focuses the drawer, page inert; close restores focus', async () => {
    setWidth(false)
    renderShell(<button>Opener</button>)
    const opener = screen.getByRole('button', { name: 'Opener' })
    opener.focus()
    await act(async () => {
      useSettingsStore.setState({ mobileMenuOpen: true })
      await new Promise((r) => requestAnimationFrame(r))
    })
    expect(screen.getByRole('button', { name: 'Close sidebar' })).toHaveFocus()
    expect(screen.getByRole('main', { hidden: true }).closest('[inert]')).not.toBeNull()
    await act(async () => { useSettingsStore.setState({ mobileMenuOpen: false }) })
    expect(opener).toHaveFocus()
    expect(screen.getByRole('main').closest('[inert]')).toBeNull()
  })
})

// Audit A21: dismissing the Free plan pill sends focus to <main>, not body.
describe('Free plan pill dismiss', () => {
  test('focus moves to main', async () => {
    const headerSlot = await import('../components/layout/headerSlot')
    const slotNode = document.createElement('div')
    document.body.appendChild(slotNode)
    const spy = vi.spyOn(headerSlot, 'useHeaderSlot').mockReturnValue({ node: slotNode })
    try {
      render(
        <MemoryRouter>
          <main id="main" tabIndex={-1} />
          <FreePlanPill />
        </MemoryRouter>,
      )
      const dismiss = screen.getByRole('button', { name: 'Dismiss' })
      dismiss.focus()
      act(() => dismiss.click())
      expect(screen.queryByRole('button', { name: 'Dismiss' })).toBeNull()
      expect(screen.getByRole('main')).toHaveFocus()
    } finally {
      spy.mockRestore()
      slotNode.remove()
    }
  })
})

// Audit A18: pages without a title row still get one h1. Same classes as
// before, so the greeting looks the same; the workspace one is sr-only.
describe('page headings', () => {
  test('the Home greeting is the h1; Workspaces has an sr-only h1', async () => {
    const { readFileSync } = await import('node:fs')
    const { resolve } = await import('node:path')
    const read = (p) => readFileSync(resolve(__dirname, '..', p), 'utf8')
    expect(read('pages/DashboardPage.jsx')).toMatch(/<h1 className="flex items-center max-w-full min-w-0 text-hero/)
    expect(read('pages/WorkspacePage.jsx')).toContain('<h1 className="sr-only">Workspaces</h1>')
  })
})
