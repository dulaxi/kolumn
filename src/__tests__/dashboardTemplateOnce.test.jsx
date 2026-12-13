import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../lib/supabase', () => {
  const { createMockSupabase } = require('./mocks/supabase')
  return { supabase: createMockSupabase() }
})
vi.mock('../utils/logger', () => ({ logError: vi.fn() }))
vi.mock('../lib/observability', () => ({ capture: vi.fn() }))

import DashboardPage from '../pages/DashboardPage'
import { useBoardStore } from '../store/boardStore'

// Audit DS24: a double click on a template makes one board, not two.
describe('Dashboard templates', () => {
  it('ignores a second click while the first board is being created', async () => {
    let finish
    const addBoard = vi.fn(() => new Promise((r) => { finish = r }))
    useBoardStore.setState({ boards: {}, addBoard, setActiveBoard: vi.fn() })
    render(<MemoryRouter><DashboardPage /></MemoryRouter>)
    const tile = screen.getByText('Sprint').closest('button')
    fireEvent.click(tile)
    fireEvent.click(tile)
    expect(addBoard).toHaveBeenCalledTimes(1)
    await act(async () => { finish('new-board') })
    fireEvent.click(tile)
    expect(addBoard).toHaveBeenCalledTimes(2)
  })
})
