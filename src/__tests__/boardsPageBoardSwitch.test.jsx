import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, act, cleanup } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'

// Audit B17: per-board UI state (filters, sort, open card, inline editor)
// must not follow you to the next board.
vi.mock('../components/board/BoardView', () => ({
  default: ({ selectedCardId, sortBy, filters }) => (
    <div data-testid="board-view" data-selected={selectedCardId || ''} data-sort={sortBy} data-labels={filters.label.join(',')} />
  ),
}))
vi.mock('../components/board/PresenceBar', () => ({ default: () => null }))
vi.mock('../components/board/CardDetailPanel', () => ({ default: () => null }))
vi.mock('../components/board/BoardSelector', () => ({
  default: ({ setFilters, setSortBy }) => (
    <>
      <button type="button" onClick={() => setFilters((f) => ({ ...f, label: ['bug'] }))}>filter bug</button>
      <button type="button" onClick={() => setSortBy('due_date')}>sort due</button>
    </>
  ),
}))

import BoardsPage from '../pages/BoardsPage'
import { useBoardStore } from '../store/boardStore'
import { useAuthStore } from '../store/authStore'

beforeEach(() => {
  useAuthStore.setState({ user: { id: 'me' }, profile: null })
  useBoardStore.setState({
    loading: false,
    activeBoardId: 'b1',
    boards: {
      b1: { id: 'b1', name: 'One', owner_id: 'me', project_id: null },
      b2: { id: 'b2', name: 'Two', owner_id: 'me', project_id: null },
    },
    columns: {},
    cards: {},
    setActiveBoard: (id) => useBoardStore.setState({ activeBoardId: id }),
  })
})

describe('switching boards', () => {
  it('drops the last board’s filters, sort and open card', () => {
    render(
      <MemoryRouter initialEntries={['/boards?board=b1']}>
        <Routes><Route path="/boards" element={<BoardsPage />} /></Routes>
      </MemoryRouter>,
    )
    act(() => { screen.getByText('filter bug').click() })
    act(() => { screen.getByText('sort due').click() })
    act(() => { window.dispatchEvent(new CustomEvent('kolumn:open-card', { detail: { cardId: 'c1' } })) })
    const view = () => screen.getByTestId('board-view')
    expect(view().dataset).toMatchObject({ selected: 'c1', sort: 'due_date', labels: 'bug' })

    act(() => { useBoardStore.setState({ activeBoardId: 'b2' }) })
    expect(view().dataset).toMatchObject({ selected: '', sort: 'manual', labels: '' })
    cleanup()
  })
})
